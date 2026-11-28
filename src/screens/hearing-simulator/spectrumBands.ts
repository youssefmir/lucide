// The live spectrum's maths, without the canvas: the analyser's bins grouped into bands that are
// even on a log frequency axis, as ears hear them. Inspired by the live spectrum of DEAFmirror2.0,
// a web hearing-loss simulator (deafanthro.github.io/deafmirror2.0).

/** The span of the chart, in Hz: from below the ISO 7029 range to just above it. */
export const LOW_HZ = 100
export const HIGH_HZ = 10_000
/** The span of levels drawn, in dBFS: quieter is the floor, louder is the top. */
export const FLOOR_DB = -100
export const TOP_DB = -20

/** Frequency ticks shown under the chart. */
export const TICKS = [
  { hz: 250, label: '250' },
  { hz: 500, label: '500' },
  { hz: 1000, label: '1k' },
  { hz: 2000, label: '2k' },
  { hz: 4000, label: '4k' },
  { hz: 8000, label: '8k Hz' },
] as const

/** Where a frequency sits on the axis, from 0 (LOW_HZ) to 1 (HIGH_HZ). */
export function xOf(hz: number): number {
  const x = Math.log(hz / LOW_HZ) / Math.log(HIGH_HZ / LOW_HZ)
  return Math.min(1, Math.max(0, x))
}

/** Where a level sits, from 0 (the floor) to 1 (the top). */
export function yOf(db: number): number {
  if (!Number.isFinite(db)) return 0
  return Math.min(1, Math.max(0, (db - FLOOR_DB) / (TOP_DB - FLOOR_DB)))
}

/** The edges of `count` bands, even on the log axis. */
export function bandEdges(count: number): number[] {
  return Array.from({ length: count + 1 }, (_, i) => LOW_HZ * (HIGH_HZ / LOW_HZ) ** (i / count))
}

/**
 * The level of each band, in dB: the mean power of the bins inside it (a band narrower than one
 * bin takes the nearest bin). `bins` is getFloatFrequencyData's output; bin i is at i × binHz.
 */
export function bandLevels(bins: ArrayLike<number>, binHz: number, edges: readonly number[]): number[] {
  const levels: number[] = []
  for (let b = 0; b < edges.length - 1; b++) {
    const from = Math.max(1, Math.ceil(edges[b] / binHz))
    const to = Math.min(bins.length - 1, Math.floor(edges[b + 1] / binHz))
    let power = 0
    let n = 0
    for (let i = from; i <= to; i++) {
      if (!Number.isFinite(bins[i])) continue
      power += 10 ** (bins[i] / 10)
      n++
    }
    if (n === 0) {
      const nearest = Math.min(bins.length - 1, Math.max(1, Math.round(Math.sqrt(edges[b] * edges[b + 1]) / binHz)))
      levels.push(Number.isFinite(bins[nearest]) ? bins[nearest] : FLOOR_DB)
    } else {
      levels.push(10 * Math.log10(power / n))
    }
  }
  return levels
}
