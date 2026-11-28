// Words that take turns in a title, as on rio.vignemale.com: each one arrives out of a blur.
// Screen readers get the last word only; with reduced motion, the last word stays put.

import { useEffect, useState } from 'react'

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function SwapWords({ words, interval = 3200, paused = false }: {
  words: readonly string[]; interval?: number; paused?: boolean
}) {
  const last = words.length - 1
  const [shown, setShown] = useState(last)

  useEffect(() => {
    if (paused || words.length < 2 || prefersReducedMotion()) return
    const timer = window.setInterval(() => setShown((i) => (i + 1) % words.length), interval)
    return () => window.clearInterval(timer)
  }, [words.length, interval, paused])

  return (
    <span className="inline-grid">
      <span className="sr-only">{words[last]}</span>
      {words.map((word, i) => (
        <span
          key={word}
          aria-hidden
          data-active={i === shown ? '' : undefined}
          className="swap-word col-start-1 row-start-1 whitespace-nowrap"
        >
          {word}
        </span>
      ))}
    </span>
  )
}
