/**
 * A bank of Web Audio biquad filters that plays a hearing threshold shift as an attenuation,
 * from 125 to 8,000 Hz: a low shelf at 125 Hz, a peaking filter at each ISO 7029 frequency
 * from 250 Hz to 8 kHz, and a high shelf.
 *
 * How the gains are set:
 * - The high shelf sits at 3 kHz, where the loss climbs fastest, and its gain is the whole
 *   8 kHz loss. It carries the big high-frequency cut, and it holds the 8 kHz value above
 *   8 kHz, where the standard stops.
 * - Neighbouring filters overlap, so setting each gain to the target at its own frequency
 *   would add up to too much loss. The other gains are solved by weighted least squares on
 *   the filters' interaction matrix, refined twice with each filter's shape at its own gain
 *   (after Välimäki and Liski, "Accurate cascade graphic equalizer", IEEE Signal Processing
 *   Letters, 2017).
 * The response then stays within half a dB of the target at every ISO frequency
 * (see filterBank.test.ts).
 *
 * The coefficients are those of the Web Audio API spec for BiquadFilterNode (after the RBJ
 * Audio EQ Cookbook), so the response computed here is the one the browser plays.
 */

import { ISO_FREQUENCIES } from './iso7029'

export type BiquadKind = 'lowshelf' | 'peaking' | 'highshelf'

export interface BandSpec {
  type: BiquadKind
  /** Hz. The centre of a peaking filter, the midpoint of a shelf. */
  frequency: number
  /** Used by peaking filters only: Web Audio shelves have a fixed slope (S = 1). */
  Q: number
}

export interface Band extends BandSpec {
  /** dB, negative for a cut. */
  gain: number
}

/** Peaking filters an octave apart get Q 1, those half an octave apart Q 1.6. */
export const BANK_LAYOUT: readonly BandSpec[] = [
  { type: 'lowshelf', frequency: 125, Q: 1 },
  { type: 'peaking', frequency: 250, Q: 1 },
  { type: 'peaking', frequency: 500, Q: 1 },
  { type: 'peaking', frequency: 1000, Q: 1 },
  { type: 'peaking', frequency: 1500, Q: 1.6 },
  { type: 'peaking', frequency: 2000, Q: 1.6 },
  { type: 'peaking', frequency: 3000, Q: 1.6 },
  { type: 'peaking', frequency: 4000, Q: 1.6 },
  { type: 'peaking', frequency: 6000, Q: 1.6 },
  { type: 'peaking', frequency: 8000, Q: 1.6 },
  { type: 'highshelf', frequency: 3000, Q: 1 },
]

interface Coefficients {
  b0: number
  b1: number
  b2: number
  a0: number
  a1: number
  a2: number
}

/** The BiquadFilterNode coefficients of the Web Audio API spec, for one band. */
export function biquadCoefficients(band: Band, sampleRate: number): Coefficients {
  const A = 10 ** (band.gain / 40)
  const w0 = (2 * Math.PI * band.frequency) / sampleRate
  const cos = Math.cos(w0)
  const sin = Math.sin(w0)
  if (band.type === 'peaking') {
    const alpha = sin / (2 * band.Q)
    return {
      b0: 1 + alpha * A,
      b1: -2 * cos,
      b2: 1 - alpha * A,
      a0: 1 + alpha / A,
      a1: -2 * cos,
      a2: 1 - alpha / A,
    }
  }
  // Shelves: S = 1, so alphaS = sin(w0) / 2 × sqrt(2).
  const k = 2 * Math.sqrt(A) * (sin / 2) * Math.SQRT2
  if (band.type === 'lowshelf') {
    return {
      b0: A * (A + 1 - (A - 1) * cos + k),
      b1: 2 * A * (A - 1 - (A + 1) * cos),
      b2: A * (A + 1 - (A - 1) * cos - k),
      a0: A + 1 + (A - 1) * cos + k,
      a1: -2 * (A - 1 + (A + 1) * cos),
      a2: A + 1 + (A - 1) * cos - k,
    }
  }
  return {
    b0: A * (A + 1 + (A - 1) * cos + k),
    b1: -2 * A * (A - 1 + (A + 1) * cos),
    b2: A * (A + 1 + (A - 1) * cos - k),
    a0: A + 1 - (A - 1) * cos + k,
    a1: 2 * (A - 1 - (A + 1) * cos),
    a2: A + 1 - (A - 1) * cos - k,
  }
}

/** The magnitude response of one band at one frequency, in dB. */
export function bandResponseDb(band: Band, frequency: number, sampleRate: number): number {
  if (band.gain === 0) return 0
  const { b0, b1, b2, a0, a1, a2 } = biquadCoefficients(band, sampleRate)
  const w = (2 * Math.PI * frequency) / sampleRate
  const c1 = Math.cos(w)
  const s1 = Math.sin(w)
  const c2 = Math.cos(2 * w)
  const s2 = Math.sin(2 * w)
  const numRe = b0 + b1 * c1 + b2 * c2
  const numIm = -(b1 * s1 + b2 * s2)
  const denRe = a0 + a1 * c1 + a2 * c2
  const denIm = -(a1 * s1 + a2 * s2)
  return 10 * Math.log10((numRe * numRe + numIm * numIm) / (denRe * denRe + denIm * denIm))
}

/** The magnitude response of the whole cascade at one frequency, in dB. */
export function bankResponseDb(bands: readonly Band[], frequency: number, sampleRate: number): number {
  return bands.reduce((sum, band) => sum + bandResponseDb(band, frequency, sampleRate), 0)
}

/**
 * A value given at the ISO frequencies, read at any frequency: straight lines between the
 * points on a log-frequency axis, as on an audiogram, and flat below 125 Hz and above 8 kHz.
 */
export function interpolateIso(valuesDb: readonly number[], frequency: number): number {
  const freqs = ISO_FREQUENCIES
  if (frequency <= freqs[0]) return valuesDb[0]
  const last = freqs.length - 1
  if (frequency >= freqs[last]) return valuesDb[last]
  let i = 0
  while (frequency > freqs[i + 1]) i++
  const t = Math.log2(frequency / freqs[i]) / Math.log2(freqs[i + 1] / freqs[i])
  return valuesDb[i] + t * (valuesDb[i + 1] - valuesDb[i])
}

/** Fitting grid: 1/12 octave from 100 Hz to 11 kHz, plus the ISO frequencies with more weight. */
const GRID_STEP_OCTAVES = 1 / 12
const GRID_LOW_HZ = 100
const GRID_HIGH_HZ = 11000
const ISO_WEIGHT = 8
const PROTOTYPE_GAIN_DB = -12
const REFINEMENTS = 2
/** A small ridge, relative to the matrix, so that the system is never singular. */
const RIDGE = 1e-6
/** Below this, a loss is treated as none. */
const FLAT_DB = 0.01

interface GridPoint {
  frequency: number
  weight: number
}

function fittingGrid(sampleRate: number): GridPoint[] {
  const top = Math.min(GRID_HIGH_HZ, 0.45 * sampleRate)
  const points: GridPoint[] = []
  for (let octave = Math.log2(GRID_LOW_HZ); 2 ** octave <= top; octave += GRID_STEP_OCTAVES) {
    points.push({ frequency: 2 ** octave, weight: 1 })
  }
  for (const frequency of ISO_FREQUENCIES) points.push({ frequency, weight: ISO_WEIGHT })
  return points
}

/** Solves the square system m × x = v by Gaussian elimination with partial pivoting. */
function solve(m: number[][], v: number[]): number[] {
  const n = v.length
  const a = m.map((row, i) => [...row, v[i]])
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    }
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    for (let row = col + 1; row < n; row++) {
      const f = a[row][col] / a[col][col]
      for (let k = col; k <= n; k++) a[row][k] -= f * a[col][k]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let row = n - 1; row >= 0; row--) {
    let sum = a[row][n]
    for (let k = row + 1; k < n; k++) sum -= a[row][k] * x[k]
    x[row] = sum / a[row][row]
  }
  return x
}

/** The x that minimises the weighted squared error of basis × x against the target. */
function leastSquares(basis: number[][], target: number[], weights: number[]): number[] {
  const n = basis[0].length
  const normal = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  const rhs = new Array<number>(n).fill(0)
  basis.forEach((row, p) => {
    const w = weights[p]
    for (let i = 0; i < n; i++) {
      rhs[i] += w * row[i] * target[p]
      for (let j = 0; j < n; j++) normal[i][j] += w * row[i] * row[j]
    }
  })
  const scale = normal.reduce((sum, row, i) => sum + row[i], 0) / n
  for (let i = 0; i < n; i++) normal[i][i] += RIDGE * scale
  return solve(normal, rhs)
}

/**
 * The bank that cuts `lossDb`, one positive value per ISO frequency in dB.
 * Returns the bands with their gains, ready to set on BiquadFilterNodes.
 */
export function designBank(lossDb: readonly number[], sampleRate: number): Band[] {
  if (lossDb.every((loss) => Math.abs(loss) < FLAT_DB)) {
    return BANK_LAYOUT.map((spec) => ({ ...spec, gain: 0 }))
  }
  const shelf: Band = { ...BANK_LAYOUT[BANK_LAYOUT.length - 1], gain: -lossDb[lossDb.length - 1] }
  const free = BANK_LAYOUT.slice(0, -1)
  const grid = fittingGrid(sampleRate)
  const weights = grid.map((p) => p.weight)
  // What the other filters must add to the high shelf.
  const target = grid.map((p) => -interpolateIso(lossDb, p.frequency) - bandResponseDb(shelf, p.frequency, sampleRate))

  // One column per filter: its response per dB of gain, measured at a prototype gain first,
  // then at the gain of the previous pass (a peaking filter's shape depends on its gain).
  const basisAt = (gains: readonly number[]) =>
    grid.map((p) =>
      free.map((spec, i) => {
        const gain = Math.abs(gains[i]) > 0.5 ? gains[i] : PROTOTYPE_GAIN_DB
        return bandResponseDb({ ...spec, gain }, p.frequency, sampleRate) / gain
      }),
    )

  let gains = leastSquares(basisAt(free.map(() => PROTOTYPE_GAIN_DB)), target, weights)
  for (let pass = 0; pass < REFINEMENTS; pass++) {
    gains = leastSquares(basisAt(gains), target, weights)
  }
  return [...free.map((spec, i) => ({ ...spec, gain: gains[i] })), shelf]
}
