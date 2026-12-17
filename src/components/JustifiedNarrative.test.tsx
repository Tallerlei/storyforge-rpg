import { render, screen, waitFor } from '@testing-library/react'
import { prepare } from 'fast-justify'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JustifiedNarrative } from './JustifiedNarrative'

vi.mock('fast-justify', () => ({
  prepare: vi.fn(() => {
    throw new Error('Justification unavailable')
  }),
  breakLines: vi.fn(),
  getLineText: vi.fn(),
}))

describe('JustifiedNarrative', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 320,
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      font: '',
      fontKerning: 'auto',
      measureText: () => ({ width: 20 }),
    } as unknown as CanvasRenderingContext2D)
  })

  it('renders every paragraph and preserves readable text when justification fails', async () => {
    render(
      <JustifiedNarrative
        text={'Der Nebel steigt zwischen den Bäumen auf.\n\nIm Unterholz wartet ein kaum hörbares Flüstern.'}
        themeKey="ardenwald"
      />,
    )

    await waitFor(() => {
      expect(prepare).toHaveBeenCalled()
      expect(screen.getByText('Der Nebel steigt zwischen den Bäumen auf.')).toBeInTheDocument()
      expect(screen.getByText('Im Unterholz wartet ein kaum hörbares Flüstern.')).toBeInTheDocument()
    })
    expect(screen.getAllByRole('paragraph')).toHaveLength(2)
    expect(screen.getAllByRole('paragraph')[0].closest('div')).toHaveAttribute('lang', 'de')
  })
})
