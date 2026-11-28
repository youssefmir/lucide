import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lineAt, parseTranscript } from './transcript'

const clip = JSON.parse(readFileSync('public/audio/restaurant/dinner.json', 'utf8')) as unknown

describe('the dinner transcript', () => {
  it('reads the transcript written with the clip: 20 to 30 seconds, two voices', () => {
    const lines = parseTranscript(clip)
    expect(lines.length).toBeGreaterThan(4)
    expect(new Set(lines.map((l) => l.speaker)).size).toBe(2)
    const duration = (clip as { duration: number }).duration
    expect(duration).toBeGreaterThanOrEqual(20)
    expect(duration).toBeLessThanOrEqual(30)
    lines.forEach((line, i) => {
      expect(line.end).toBeGreaterThan(line.start)
      if (i > 0) expect(line.start).toBeGreaterThanOrEqual(lines[i - 1].end - 0.5)
    })
    expect(lines.at(-1)!.end).toBeLessThanOrEqual(duration)
  })

  it('finds the line being said, and keeps the last one between lines', () => {
    const lines = parseTranscript(clip)
    expect(lineAt(lines, 0)).toBeNull()
    expect(lineAt(lines, lines[0].start + 0.1)).toBe(0)
    expect(lineAt(lines, lines[2].end - 0.1)).toBe(2)
    expect(lineAt(lines, (lines[2].end + lines[3].start) / 2)).toBe(2)
    expect(lineAt(lines, 999)).toBe(lines.length - 1)
  })

  it('ignores a malformed file', () => {
    expect(parseTranscript(null)).toEqual([])
    expect(parseTranscript({ lines: [{ speaker: 'Ava' }] })).toEqual([])
  })
})
