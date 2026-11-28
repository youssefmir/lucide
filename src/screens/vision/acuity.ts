// Letter geometry for the tumbling E chart.
//
// Copied from Pulsar (https://github.com/4woken/Health-Monitoring-Software,
// src/selftests/vision/acuity.ts): letterMm, logMARof, chartLines and snellen, unchanged.
// Pulsar's near-vision distance, iris distance measurement and Amsler grid are left out.
//
// Sizes follow the logMAR scale: a letter of logMAR 0 (10/10, 6/6) is 5 minutes of arc tall, with
// strokes of 1 minute of arc (docs/FACTS.md, section 8b), and each line is 0.1 logMAR (about 26%)
// bigger than the next.

export type Direction = 'right' | 'left' | 'up' | 'down'
export const DIRECTIONS: Direction[] = ['right', 'left', 'up', 'down']
export const LETTERS_PER_LINE = 5

const ARCMIN = Math.PI / (180 * 60)

/** Height of a letter of this logMAR at this distance, mm. */
export const letterMm = (logMAR: number, distanceMm: number) =>
  distanceMm * Math.tan(5 * ARCMIN * 10 ** logMAR)

/** logMAR of a letter of this height at this distance. */
export const logMARof = (heightMm: number, distanceMm: number) =>
  Math.log10(Math.atan(heightMm / distanceMm) / (5 * ARCMIN))

export interface Line {
  /** Size of one stroke of the E, device pixels: the letter is five strokes tall. */
  unit: number
  /** logMAR of the letter as drawn at the test distance. */
  logMAR: number
}

/**
 * The lines to read, largest first, from about logMAR 1.0 down to the smallest the screen can draw.
 * Each line's size is rounded to whole pixels, and its logMAR is that of the drawn size.
 */
export function chartLines(distanceMm: number, devicePxPerMm: number): Line[] {
  const lines: Line[] = []
  for (let step = 10; step >= -3; step--) {
    const target = step / 10
    const unit = Math.round((letterMm(target, distanceMm) * devicePxPerMm) / 5)
    if (unit < 1) break
    if (lines.length && lines[lines.length - 1].unit === unit) continue
    lines.push({ unit, logMAR: Number(logMARof((unit * 5) / devicePxPerMm, distanceMm).toFixed(2)) })
  }
  return lines
}

/** "20/25" for logMAR 0.1. */
export function snellen(logMAR: number): string {
  const denominator = 20 * 10 ** logMAR
  const steps = [10, 12.5, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400]
  const nearest = steps.reduce((a, b) => (Math.abs(b - denominator) < Math.abs(a - denominator) ? b : a))
  return `20/${nearest}`
}

// ---------------------------------------------------------------------------------------------
// Lucide additions: acuity in tenths, the French scale the members know ("5/10").

/** Decimal acuity: 10 to the power of minus the logMAR (docs/FACTS.md, section 8d). */
export const decimalAcuity = (logMAR: number) => 10 ** -logMAR

/** Acuity in tenths, to one decimal: 5 for logMAR 0.3, 10 for logMAR 0. */
export const tenths = (logMAR: number) => Math.round(decimalAcuity(logMAR) * 100) / 10

/**
 * "5/10" for logMAR 0.3, "3.2/10" for logMAR 0.5. The chart stops at 10/10, so anything better
 * reads "10/10".
 */
export function formatTenths(logMAR: number): string {
  const t = Math.min(10, tenths(logMAR))
  return `${Number.isInteger(t) ? t : t.toFixed(1)}/10`
}

/**
 * The test scores a miss of its first line (about logMAR 1.0) one line above it, so a saved result
 * from here up means that even the largest letters were missed.
 */
export const BELOW_CHART_LOGMAR = 1.05

/** The result as the member reads it: "6.3/10", or "Below 1/10" when the largest letters were missed. */
export const acuityLabel = (logMAR: number) =>
  logMAR >= BELOW_CHART_LOGMAR - 1e-9 ? 'Below 1/10' : formatTenths(logMAR)
