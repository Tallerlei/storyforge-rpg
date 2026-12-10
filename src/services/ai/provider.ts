import { z } from 'zod'
import {
  narratorResponseSchema,
  pendingCheckSchema,
  type NarratorResponse,
  type PendingCheck,
} from '../../domain/schemas'
import type { ProviderSettings } from '../persistence/settings'
import { ProviderError, providerErrorFromStatus } from './errors'

type JsonSchema = z.ZodType

export async function requestNarration(prompt: string, settings: ProviderSettings, signal?: AbortSignal): Promise<NarratorResponse> {
  return requestJson(prompt, narratorResponseSchema, settings, signal)
}

export async function requestCheckProposal(
  prompt: string,
  settings: ProviderSettings,
  signal?: AbortSignal,
): Promise<PendingCheck | null> {
  const response = await requestJson(
    prompt,
    z.object({ check: pendingCheckSchema.nullable() }).strict(),
    settings,
    signal,
  )
  return response.check
}

export async function requestCampaignSummary(
  prompt: string,
  settings: ProviderSettings,
  signal?: AbortSignal,
): Promise<string> {
  const response = await requestJson(
    prompt,
    z.object({ summary: z.string().min(1).max(8_000) }).strict(),
    settings,
    signal,
  )
  return response.summary
}

export async function testProviderConnection(settings: ProviderSettings, signal?: AbortSignal): Promise<void> {
  await requestJson(
    'Return this exact JSON object: {"ok":true}.',
    z.object({ ok: z.literal(true) }).strict(),
    settings,
    signal,
  )
}

async function requestJson<TSchema extends JsonSchema>(
  prompt: string,
  schema: TSchema,
  settings: ProviderSettings,
  signal?: AbortSignal,
): Promise<z.infer<TSchema>> {
  if (!settings.model || !settings.baseUrl || (settings.preset !== 'ollama' && !settings.apiKey)) {
    throw new ProviderError('configuration', 'Choose a provider/model and enter an API key in Settings.')
  }

  let raw: string
  try {
    raw =
      settings.provider === 'gemini'
        ? await callGemini(prompt, schema, settings, signal)
        : await callOpenAiCompatible(prompt, settings, signal)
  } catch (error) {
    if (error instanceof ProviderError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ProviderError('network', 'The provider could not be reached. Check network, URL, and browser CORS rules.', {
      cause: error,
    })
  }

  const parsed = parseJson(raw)
  const result = schema.safeParse(parsed)
  if (result.success) return result.data

  const repairPrompt = `${prompt}\n\nThe previous response failed validation: ${result.error.message}\nReturn only corrected JSON for the required schema, with no markdown fence or explanation.`
  let repaired: string
  try {
    repaired =
      settings.provider === 'gemini'
        ? await callGemini(repairPrompt, schema, settings, signal)
        : await callOpenAiCompatible(repairPrompt, settings, signal)
  } catch (error) {
    if (error instanceof ProviderError) throw error
    throw new ProviderError('invalid-response', 'The model returned invalid JSON and the repair request failed.', {
      cause: error,
    })
  }
  const repairedResult = schema.safeParse(parseJson(repaired))
  if (!repairedResult.success) {
    throw new ProviderError('invalid-response', 'The model returned invalid structured output twice. Retry the turn or change model.')
  }
  return repairedResult.data
}

function parseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try {
    return JSON.parse(cleaned)
  } catch (error) {
    throw new ProviderError('invalid-response', 'The model response was not valid JSON.', { cause: error })
  }
}

async function callGemini(
  prompt: string,
  schema: JsonSchema,
  settings: ProviderSettings,
  signal?: AbortSignal,
): Promise<string> {
  const jsonSchema = z.toJSONSchema(schema)
  delete jsonSchema.$schema
  const fallbackModel = settings.model === 'gemini-3.8-flash'
    ? 'gemini-3.6-flash'
    : settings.model
  const attempts = [settings.model, fallbackModel, fallbackModel]
  let lastUnavailable: ProviderError | undefined

  for (const [index, model] of attempts.entries()) {
    try {
      const url = `${settings.baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(model)}:generateContent`
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': settings.apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.75,
            responseFormat: {
              text: {
                mimeType: 'APPLICATION_JSON',
                schema: jsonSchema,
              },
            },
          },
        }),
        signal,
      })
      if (!response.ok) throw providerErrorFromStatus(response.status, await response.text())
      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('')
      if (!text) throw new ProviderError('invalid-response', 'Gemini returned no text.')
      return text
    } catch (error) {
      if (!(error instanceof ProviderError) || error.code !== 'unavailable') throw error
      lastUnavailable = error
      if (index < attempts.length - 1) await waitForRetry(650 * (index + 1), signal)
    }
  }

  throw new ProviderError(
    'unavailable',
    'Gemini is still heavily loaded. Try again in 20–30 seconds or choose gemini-3.6-flash in Settings.',
    { cause: lastUnavailable },
  )
}

function waitForRetry(milliseconds: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, milliseconds)
    signal?.addEventListener('abort', abort, { once: true })
  })
}

async function callOpenAiCompatible(prompt: string, settings: ProviderSettings, signal?: AbortSignal): Promise<string> {
  const response = await fetch(`${settings.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(settings.apiKey ? { Authorization: `Bearer ${settings.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: settings.model,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.75,
    }),
    signal,
  })
  if (!response.ok) throw providerErrorFromStatus(response.status, await response.text())
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const text = payload.choices?.[0]?.message?.content
  if (!text) throw new ProviderError('invalid-response', 'The provider returned no text.')
  return text
}
