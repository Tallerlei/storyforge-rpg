import { useEffect, useMemo, useRef } from 'react'
import { breakLines, getLineText, prepare } from 'fast-justify'

interface Props {
  text: string
  themeKey?: string
  lang?: string
  className?: string
}

type AnimationFrameScheduler = (callback: FrameRequestCallback) => number
type AnimationFrameCanceler = (handle: number) => void

export function JustifiedNarrative({ text, themeKey, lang = 'de', className }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const paragraphs = useMemo(
    () => text.split(/\n+/).map((paragraph) => paragraph.trim()).filter(Boolean),
    [text],
  )

  useEffect(() => {
    const element = container.current
    if (!element) return

    let disposed = false
    let frame: number | undefined
    let lastWidth = Number.NaN
    const requestFrame: AnimationFrameScheduler = globalThis.requestAnimationFrame
      ?? ((callback) => window.setTimeout(() => callback(performance.now()), 0))
    const cancelFrame: AnimationFrameCanceler = globalThis.cancelAnimationFrame
      ?? ((handle) => window.clearTimeout(handle))

    const restoreText = () => {
      element.querySelectorAll('p').forEach((paragraph, index) => {
        paragraph.textContent = paragraphs[index] ?? ''
      })
    }

    const justify = (width: number) => {
      if (disposed || width <= 0 || Math.abs(width - lastWidth) < 0.5) return
      lastWidth = width

      try {
        const context = document.createElement('canvas').getContext('2d')
        if (!context) {
          restoreText()
          return
        }

        element.querySelectorAll('p').forEach((paragraph, index) => {
          const source = paragraphs[index] ?? ''
          paragraph.textContent = source

          const style = getComputedStyle(paragraph)
          context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
          context.fontKerning = 'none'

          const prepared = prepare(source, (word) => context.measureText(word).width)
          const fragment = document.createDocumentFragment()

          breakLines(prepared, paragraph.clientWidth || width).lines.forEach((line, lineIndex, lines) => {
            const span = document.createElement('span')
            span.className = 'justified-narrative__line'
            span.textContent = getLineText(prepared, line)
            span.style.wordSpacing = `${line.wordSpacing}px`
            span.style.letterSpacing = `${line.letterSpacing}px`
            span.style.marginInlineStart = `${-line.startHang}px`
            fragment.append(span)
            if (lineIndex < lines.length - 1) fragment.append(document.createTextNode(' '))
          })

          paragraph.replaceChildren(fragment)
        })
      } catch {
        restoreText()
      }
    }

    const schedule = (width: number) => {
      if (frame !== undefined) cancelFrame(frame)
      frame = requestFrame(() => {
        frame = undefined
        justify(width)
      })
    }

    const start = async () => {
      try {
        if (document.fonts?.ready) await document.fonts.ready
      } catch {
        restoreText()
        return
      }
      if (!disposed) schedule(element.clientWidth || element.getBoundingClientRect().width)
    }

    void start()

    const observer = typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => {
          const width = entries[0]?.contentRect.width
          if (width !== undefined) schedule(width)
        })
      : undefined
    observer?.observe(element)

    return () => {
      disposed = true
      if (frame !== undefined) cancelFrame(frame)
      observer?.disconnect()
    }
  }, [paragraphs, themeKey])

  return (
    <div
      ref={container}
      className={`justified-narrative${className ? ` ${className}` : ''}`}
      lang={lang}
    >
      {paragraphs.map((paragraph, index) => (
        <p key={`${index}-${paragraph}`}>{paragraph}</p>
      ))}
    </div>
  )
}
