// The beep test of the hearing simulator, without the sound: tones that fade out, the level at
// which the member stops hearing each one, and the "hearing age" those levels point to.
//
// The headphones are not calibrated, so the levels are relative: what counts is how much worse the
// high pitches are than 500 Hz and 1 kHz. That shape is compared with the median curves of ISO 7029
// (2000 edition, docs/FACTS.md section 7): the age whose curve fits best is the hearing age.

import { ALPHA, ISO_FREQUENCIES, ISO_MIN_AGE, type Sex } from './iso7029'

/** The test order: 1 kHz first, as audiologists do, then up, then 500 Hz. */
export const TONE_FREQUENCIES = [1000, 2000, 4000, 8000, 500] as const
export type ToneHz = (typeof TONE_FREQUENCIES)[number]

/** Each tone starts clearly audible and fades by FADE_DB_PER_S down to the floor. */
export const START_DBFS = -20
export const FLOOR_DBFS = -100
export const FADE_DB_PER_S = 8
/** Beeps of 220 ms, one every 350 ms. */
export const PULSE_ON_S = 0.22
export const PULSE_PERIOD_S = 0.35
/** People tap a moment after the tone has gone: the threshold is read this much earlier. */
export const REACTION_S = 0.3
/** How long a tone lasts before it counts as "heard down to the floor". */
export const TONE_SECONDS = (START_DBFS - FLOOR_DBFS) / FADE_DB_PER_S + 0.5

/** The hearing ages the fit can return. */
export const MIN_HEARING_AGE = ISO_MIN_AGE
export const MAX_HEARING_AGE = 85

/** The level of the tone, in dBFS, `seconds` after it started. */
export function levelAt(seconds: number): number {
  return Math.max(FLOOR_DBFS, START_DBFS - FADE_DB_PER_S * Math.max(0, seconds))
}

/** The threshold when the member taps `seconds` after the start, net of the reaction time. */
export function thresholdAtTap(seconds: number): number {
  return levelAt(seconds - REACTION_S)
}

const REFERENCE: readonly ToneHz[] = [500, 1000]
const SLOPE: readonly ToneHz[] = [2000, 4000, 8000]
const isoIndex = (hz: ToneHz) => ISO_FREQUENCIES.indexOf(hz)

/**
 * The age whose median ISO 7029 curve best matches the beep test, by least squares on the high
 * pitches, each measured against the mean of 500 Hz and 1 kHz. Null until every tone is measured.
 */
export function hearingAgeFrom(thresholds: Partial<Record<ToneHz, number>>, sex: Sex): number | null {
  if (!TONE_FREQUENCIES.every((hz) => Number.isFinite(thresholds[hz]))) return null
  const t = thresholds as Record<ToneHz, number>
  const ref = (t[500] + t[1000]) / 2
  const measured = SLOPE.map((hz) => t[hz] - ref)

  let best = MIN_HEARING_AGE
  let bestError = Infinity
  for (let age = MIN_HEARING_AGE; age <= MAX_HEARING_AGE; age++) {
    const shift = (hz: ToneHz) => ALPHA[sex][isoIndex(hz)] * (age - ISO_MIN_AGE) ** 2
    const refShift = (shift(REFERENCE[0]) + shift(REFERENCE[1])) / 2
    const error = SLOPE.reduce((sum, hz, i) => sum + (measured[i] - (shift(hz) - refShift)) ** 2, 0)
    if (error < bestError) {
      bestError = error
      best = age
    }
  }
  return best
}
