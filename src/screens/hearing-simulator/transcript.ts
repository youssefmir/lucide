// What the two diners say, with timings: public/audio/restaurant/dinner.json, written by
// scripts/audio-restaurant/build_restaurant.py next to the clip.

import { useEffect, useState } from 'react'

export interface TranscriptLine {
  speaker: string
  text: string
  /** Seconds into the clip. */
  start: number
  end: number
}

export function parseTranscript(body: unknown): TranscriptLine[] {
  const lines = (body as { lines?: unknown } | null)?.lines
  if (!Array.isArray(lines)) return []
  return lines.filter(
    (l): l is TranscriptLine =>
      !!l &&
      typeof l.speaker === 'string' &&
      typeof l.text === 'string' &&
      typeof l.start === 'number' &&
      typeof l.end === 'number',
  )
}

/** The line being said at a time in the clip, or the last one said; null before the first. */
export function lineAt(lines: readonly TranscriptLine[], seconds: number): number | null {
  let index: number | null = null
  for (let i = 0; i < lines.length; i++) {
    if (seconds >= lines[i].start) index = i
  }
  return index
}

export function useTranscript(url: string): TranscriptLine[] {
  const [lines, setLines] = useState<TranscriptLine[]>([])
  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: unknown) => setLines(parseTranscript(body)))
      .catch(() => {})
    return () => controller.abort()
  }, [url])
  return lines
}
