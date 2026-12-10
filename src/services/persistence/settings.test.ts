import { beforeEach, describe, expect, it } from 'vitest'
import { defaultSettings, loadProviderSettings } from './settings'

describe('provider settings', () => {
  beforeEach(() => localStorage.clear())

  it('migrates the retired Gemini 2.5 Flash model without discarding the key', () => {
    localStorage.setItem('storyforge.provider-settings.v1', JSON.stringify({
      ...defaultSettings,
      apiKey: 'saved-test-key',
      model: 'gemini-2.5-flash',
    }))

    expect(loadProviderSettings()).toMatchObject({
      apiKey: 'saved-test-key',
      model: 'gemini-3.8-flash',
    })
  })

  it('preserves an explicitly selected OpenAI-compatible model', () => {
    localStorage.setItem('storyforge.provider-settings.v1', JSON.stringify({
      ...defaultSettings,
      provider: 'openai-compatible',
      preset: 'custom',
      model: 'custom-model',
    }))

    expect(loadProviderSettings().model).toBe('custom-model')
  })
})
