import { describe, expect, it } from 'vitest'
import {
  axisMaxDb,
  bandPath,
  linePath,
  nearestIndex,
  pitchLabel,
  visibleLabels,
  xOf,
  yOf,
  type Frame,
} from './audiogramGeometry'
import { ISO_FREQUENCIES } from './iso7029'

const frame: Frame = { width: 600, height: 300, left: 40, right: 60, top: 20, bottom: 30, maxDb: 60 }

describe('audiogram geometry', () => {
  it('puts pitch on a log axis: each octave takes the same width', () => {
    expect(xOf(125, frame)).toBe(40)
    expect(xOf(8000, frame)).toBeCloseTo(540)
    const octave = xOf(250, frame) - xOf(125, frame)
    expect(xOf(4000, frame) - xOf(2000, frame)).toBeCloseTo(octave)
  })

  it('draws the loss downwards, from 0 dB at the top', () => {
    expect(yOf(0, frame)).toBe(20)
    expect(yOf(60, frame)).toBe(270)
    expect(yOf(30, frame)).toBe(145)
  })

  it('rounds the loss axis to the next 10 dB, 40 at least', () => {
    expect(axisMaxDb([59.5, 3])).toBe(60)
    expect(axisMaxDb([40.6])).toBe(50)
    expect(axisMaxDb([12])).toBe(40)
  })

  it('draws a line through every ISO frequency, and closes a band', () => {
    const values = ISO_FREQUENCIES.map(() => 10)
    expect(linePath(values, frame).match(/[ML]/g)).toHaveLength(ISO_FREQUENCIES.length)
    const band = bandPath(values, values.map((v) => v + 10), frame)
    expect(band.startsWith('M ')).toBe(true)
    expect(band.endsWith(' Z')).toBe(true)
    expect(band.match(/L/g)).toHaveLength(2 * ISO_FREQUENCIES.length - 1)
  })

  it('snaps the pointer to the nearest ISO frequency', () => {
    expect(nearestIndex(0, frame)).toBe(0)
    expect(nearestIndex(xOf(4000, frame) + 3, frame)).toBe(ISO_FREQUENCIES.indexOf(4000))
    expect(nearestIndex(999, frame)).toBe(ISO_FREQUENCIES.length - 1)
  })

  it('drops end labels that would overlap, keeping the first ones', () => {
    const labels = [
      { id: 'target', y: 200 },
      { id: 'today', y: 120 },
      { id: 'aided', y: 130 },
    ]
    expect(visibleLabels(labels, 16).map((l) => l.id)).toEqual(['target', 'today'])
  })

  it('names pitches the way people read them', () => {
    expect(pitchLabel(4000)).toBe('4 kHz')
    expect(pitchLabel(1500)).toBe('1.5 kHz')
    expect(pitchLabel(500)).toBe('500 Hz')
  })
})
