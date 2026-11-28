// The rules of the watch screen. Provisional: to review with an Alan doctor (issue 12).
// Every figure comes from docs/FACTS.md.

import type { LeverStatus } from '../../levers'

/**
 * Steps and dementia: del Pozo Cruz B, Ahmadi M, Naismith SL, Stamatakis E. "Association of Daily
 * Step Count and Intensity With Incident Dementia in 78 430 Adults Living in the UK".
 * JAMA Neurology 2022;79(10):1059-1063, doi:10.1001/jamaneurol.2022.2672 (docs/FACTS.md, section 4).
 * Associations seen in a population, not proven effects for one person.
 */
export const STEPS_STUDY = {
  participants: 78_430,
  /** The "minimal" dose: HR 0.75 (0.67 to 0.83). */
  minimal: { steps: 3_826, lowerRiskPercent: 25 },
  /** The "optimal" dose: HR 0.49 (0.39 to 0.62). */
  optimal: { steps: 9_826, lowerRiskPercent: 51 },
  citation: 'del Pozo Cruz et al., JAMA Neurology 2022',
} as const

/** The lever reads the mean daily steps over the member's last 90 days of data (spec, "Rules in code"). */
export const LEVER_WINDOW_DAYS = 90

/**
 * Sleep, a side signal: Sabia S, Fayosse A, Dumurgier J, et al. "Association of sleep duration in
 * middle and old age with incidence of dementia". Nature Communications 2021;12:2289,
 * doi:10.1038/s41467-021-22354-2 (docs/FACTS.md, section 5). Short sleep is 6 hours or less,
 * against 7 hours. Sleep is not one of the 14 Lancet factors (docs/FACTS.md, section 1).
 */
export const SLEEP_STUDY = {
  shortSleepHours: 6,
  /** HR 1.22 (1.01 to 1.48) at age 50, HR 1.37 (1.10 to 1.72) at age 60. */
  higherRiskPercent: { at50: 22, at60: 37 },
  citation: 'Sabia et al., Nature Communications 2021',
} as const

export type StepsBand = 'below-minimal' | 'minimal' | 'optimal' | 'unknown'

/** Where a mean daily step count sits against the two doses of the study. */
export function stepsBand(meanDailySteps: number | null | undefined): StepsBand {
  if (meanDailySteps == null || !Number.isFinite(meanDailySteps)) return 'unknown'
  if (meanDailySteps < STEPS_STUDY.minimal.steps) return 'below-minimal'
  return meanDailySteps >= STEPS_STUDY.optimal.steps ? 'optimal' : 'minimal'
}

/** The `inactivity` lever: orange below 3,826 steps a day, green from 3,826, unknown without data. */
export function inactivityStatus(meanDailySteps: number | null | undefined): LeverStatus {
  const band = stepsBand(meanDailySteps)
  if (band === 'unknown') return 'unknown'
  return band === 'below-minimal' ? 'orange' : 'green'
}

/** Steps a day still missing to the next dose, rounded to 10; null at the optimal dose or without data. */
export function stepsToNextDose(meanDailySteps: number | null | undefined): number | null {
  const band = stepsBand(meanDailySteps)
  if (band === 'unknown' || band === 'optimal') return null
  const target = band === 'below-minimal' ? STEPS_STUDY.minimal.steps : STEPS_STUDY.optimal.steps
  return Math.max(10, Math.round((target - (meanDailySteps as number)) / 10) * 10)
}

/** Nights of 6 hours or less, in whole percent of the nights measured; null without nights. */
export function shortNightPercent(sleep: { nights: number; shortNights: number }): number | null {
  return sleep.nights === 0 ? null : Math.round((100 * sleep.shortNights) / sleep.nights)
}
