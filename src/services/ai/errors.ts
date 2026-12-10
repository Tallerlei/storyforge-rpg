export class ProviderError extends Error {
  readonly code: 'auth' | 'quota' | 'unavailable' | 'network' | 'invalid-response' | 'configuration'

  constructor(code: ProviderError['code'], message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ProviderError'
    this.code = code
  }
}

export function providerErrorFromStatus(status: number, body: string): ProviderError {
  if (status === 401 || status === 403 || body.includes('API_KEY_INVALID')) {
    return new ProviderError('auth', 'The provider rejected this API key. Check it in Settings.')
  }
  if (status === 429) {
    return new ProviderError('quota', 'The provider rate limit or daily quota was reached. Wait or switch provider.')
  }
  if (status === 502 || status === 503 || status === 504 || body.includes('"UNAVAILABLE"')) {
    return new ProviderError('unavailable', 'The model is temporarily overloaded.')
  }
  if (status >= 400) {
    return new ProviderError('network', `Provider request failed (${status}). ${body.slice(0, 180)}`)
  }
  return new ProviderError('network', 'The provider request failed.')
}
