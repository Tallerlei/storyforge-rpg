import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestNarration } from './provider'
import type { ProviderSettings } from '../persistence/settings'

const settings: ProviderSettings = {
  provider: 'openai-compatible',
  preset: 'custom',
  apiKey: 'not-a-real-key',
  baseUrl: 'https://example.invalid/v1',
  model: 'test',
  soundEnabled: false,
  narrationEnabled: false,
  voiceName: '',
}

const geminiSettings: ProviderSettings = {
  ...settings,
  provider: 'gemini',
  preset: 'gemini',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  model: 'gemini-3.8-flash',
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('provider boundary', () => {
  it('accepts narration-only JSON with action checks', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            narrative: 'Nebel zieht zwischen den Mauern auf.',
            suggestedActions: [
              { label: 'Horch nach Schritten', check: null },
              { label: 'Bleib stehen', check: null },
            ],
          }),
        },
      }],
    }), { status: 200 })))
    await expect(requestNarration('prompt', settings)).resolves.toMatchObject({
      narrative: expect.any(String),
    })
  })

  it('repairs one malformed response but rejects repeated schema violations', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        choices: [{ message: { content: '{"narrative":"x","stateChanges":{"hpDelta":-20}}' } }],
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        choices: [{ message: { content: '{"narrative":"x","stateChanges":{"hpDelta":-20}}' } }],
      }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(requestNarration('prompt', settings)).rejects.toThrow('twice')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('reports Google invalid-key responses as authentication errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: {
        code: 400,
        status: 'INVALID_ARGUMENT',
        details: [{ reason: 'API_KEY_INVALID' }],
      },
    }), { status: 400 })))

    await expect(requestNarration('prompt', geminiSettings)).rejects.toThrow(
      'The provider rejected this API key',
    )
  })

  it('falls back to the available previous-generation model on overload', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        error: { code: 503, status: 'UNAVAILABLE', message: 'Model is overloaded.' },
      }), { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                narrative: 'Der Weg ist frei.',
                suggestedActions: [
                  { label: 'Weiter', check: null },
                  { label: 'Warten', check: null },
                ],
              }),
            }],
          },
        }],
      }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const request = requestNarration('prompt', geminiSettings)
    await vi.advanceTimersByTimeAsync(650)

    await expect(request).resolves.toMatchObject({ narrative: 'Der Weg ist frei.' })
    expect(fetchMock.mock.calls[0][0]).toContain('gemini-3.8-flash')
    expect(fetchMock.mock.calls[1][0]).toContain('gemini-3.6-flash')
  })

  it('uses the CORS-compatible Gemini generateContent API and extracts output', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
            narrative: 'Der Mond steht über dem Tor.',
            suggestedActions: [
              { label: 'Öffne das Tor', check: null },
              { label: 'Lausche', check: null },
            ],
            }),
          }],
        },
      }],
    }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await requestNarration('prompt', geminiSettings)

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent')
    expect(init.headers).toMatchObject({
      'x-goog-api-key': 'not-a-real-key',
    })
    expect(init.headers).not.toHaveProperty('Api-Revision')
    const body = JSON.parse(init.body)
    expect(body).toMatchObject({
      contents: [{ role: 'user', parts: [{ text: 'prompt' }] }],
      generationConfig: {
        responseFormat: {
          text: {
            mimeType: 'APPLICATION_JSON',
          },
        },
      },
    })
    expect(body.generationConfig.responseFormat.text.schema.$schema).toBeUndefined()
  })
})
