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

afterEach(() => vi.unstubAllGlobals())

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
})
