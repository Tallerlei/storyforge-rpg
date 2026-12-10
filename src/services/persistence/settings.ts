import { z } from 'zod'

const settingsSchema = z
  .object({
    provider: z.enum(['gemini', 'openai-compatible']),
    preset: z.enum(['custom', 'gemini', 'groq', 'openrouter', 'ollama']),
    apiKey: z.string().max(1_000),
    baseUrl: z.url().max(1_000),
    model: z.string().min(1).max(200),
    soundEnabled: z.boolean(),
    narrationEnabled: z.boolean(),
    voiceName: z.string().max(200),
  })
  .strict()

export type ProviderSettings = z.infer<typeof settingsSchema>

const STORAGE_KEY = 'storyforge.provider-settings.v1'

export const defaultSettings: ProviderSettings = {
  provider: 'gemini',
  preset: 'gemini',
  apiKey: '',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  model: 'gemini-3.8-flash',
  soundEnabled: false,
  narrationEnabled: false,
  voiceName: '',
}

export function loadProviderSettings(): ProviderSettings {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return defaultSettings
  try {
    const settings = settingsSchema.parse(JSON.parse(raw))
    if (settings.provider === 'gemini' && settings.model === 'gemini-2.5-flash') {
      return { ...settings, model: defaultSettings.model }
    }
    return settings
  } catch {
    return defaultSettings
  }
}

export function saveProviderSettings(settings: ProviderSettings): void {
  settingsSchema.parse(settings)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

export function clearProviderSettings(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function applyProviderPreset(preset: ProviderSettings['preset']): ProviderSettings {
  switch (preset) {
    case 'gemini':
      return { ...defaultSettings, preset, provider: 'gemini' }
    case 'groq':
      return {
        ...defaultSettings,
        preset,
        provider: 'openai-compatible',
        baseUrl: 'https://api.groq.com/openai/v1',
        model: 'openai/gpt-oss-20b',
      }
    case 'openrouter':
      return {
        ...defaultSettings,
        preset,
        provider: 'openai-compatible',
        baseUrl: 'https://openrouter.ai/api/v1',
        model: 'openrouter/free',
      }
    case 'ollama':
      return {
        ...defaultSettings,
        preset,
        provider: 'openai-compatible',
        baseUrl: 'http://localhost:11434/v1',
        model: 'llama3.2',
        apiKey: 'ollama',
      }
    case 'custom':
      return { ...defaultSettings, preset, provider: 'openai-compatible', baseUrl: 'https://api.example.com/v1', model: 'model-name' }
  }
}
