// The geometry of the audiogram: pitch on a log axis from 125 Hz to 8 kHz, loss in dB
// growing downwards, as on a hearing test report.

import { ISO_FREQUENCIES } from './iso7029'

export interface Frame {
  width: number
  height: number
  left: number
  right: number
  top: number
  bottom: number
  /** The bottom of the loss axis, in dB. */
  maxDb: number
}

/** Octave ticks, as on an audiogram. */
export const PITCH_TICKS: readonly { hz: number; label: string }[] = [
  { hz: 125, label: '125' },
  { hz: 250, label: '250' },
  { hz: 500, label: '500' },
  { hz: 1000, label: '1k' },
  { hz: 2000, label: '2k' },
  { hz: 4000, label: '4k' },
  { hz: 8000, label: '8k' },
]

const LOW_HZ = ISO_FREQUENCIES[0]
const HIGH_HZ = ISO_FREQUENCIES[ISO_FREQUENCIES.length - 1]

/** The loss axis goes down to the next 10 dB, and at least to 40 dB. */
export function axisMaxDb(values: readonly number[]): number {
  return Math.max(40, Math.ceil(Math.max(0, ...values) / 10) * 10)
}

export function xOf(hz: number, f: Frame): number {
  const t = Math.log2(hz / LOW_HZ) / Math.log2(HIGH_HZ / LOW_HZ)
  return f.left + t * (f.width - f.left - f.right)
}

export function yOf(db: number, f: Frame): number {
  return f.top + (db / f.maxDb) * (f.height - f.top - f.bottom)
}

const point = (hz: number, db: number, f: Frame) => `${xOf(hz, f).toFixed(1)} ${yOf(db, f).toFixed(1)}`

/** A line through the values at the ISO frequencies. */
export function linePath(values: readonly number[], f: Frame): string {
  return values.map((db, i) => `${i === 0 ? 'M' : 'L'} ${point(ISO_FREQUENCIES[i], db, f)}`).join(' ')
}

/** The band between two lines, closed. */
export function bandPath(upper: readonly number[], lower: readonly number[], f: Frame): string {
  const forward = upper.map((db, i) => point(ISO_FREQUENCIES[i], db, f))
  const back = lower.map((db, i) => point(ISO_FREQUENCIES[i], db, f)).reverse()
  return `M ${forward.join(' L ')} L ${back.join(' L ')} Z`
}

/** The index of the ISO frequency nearest to an x position. */
export function nearestIndex(x: number, f: Frame): number {
  let best = 0
  ISO_FREQUENCIES.forEach((hz, i) => {
    if (Math.abs(xOf(hz, f) - x) < Math.abs(xOf(ISO_FREQUENCIES[best], f) - x)) best = i
  })
  return best
}

/**
 * End labels that would overlap are dropped rather than nudged away from their line:
 * the legend still names every series. Items earlier in the list win.
 */
export function visibleLabels<T extends { y: number }>(items: readonly T[], minGap: number): T[] {
  const kept: T[] = []
  for (const item of items) {
    if (kept.every((k) => Math.abs(k.y - item.y) >= minGap)) kept.push(item)
  }
  return kept
}

/** "4 kHz", "1.5 kHz", "500 Hz". */
export function pitchLabel(hz: number): string {
  return hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`
}
