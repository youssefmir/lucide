// Age norms for the watch screen, steps a day and sleep a night by age group, and the sentences
// that compare the member with them. Figures and sources: docs/FACTS.md, section 16. An empty
// table shows no comparison.

import { LATER_AGE, type NormTable } from '../../ageNorms'
import { formatInt } from './copy'

/** UK Biobank, wrist accelerometer, men and women together (docs/FACTS.md, 16a). */
const UK_BIOBANK_STEPS = [
  { from: 40, to: 49, value: 9_406 },
  { from: 50, to: 59, value: 9_250 },
  { from: 60, to: 69, value: 9_246 },
  { from: 70, to: 79, value: 8_578 },
]

export const STEPS_NORMS: NormTable = {
  statistic: 'median',
  bySex: false,
  male: UK_BIOBANK_STEPS,
  female: UK_BIOBANK_STEPS,
  citation: 'UK Biobank wrist sensors (Small et al., 2024)',
}

export const SLEEP_NORMS: NormTable = {
  statistic: 'mean',
  bySex: true,
  male: [],
  female: [],
  citation: '',
}

type Person = 'man' | 'woman' | 'person'

/** The headline of the steps comparison, from the member's mean and the two typical values. */
export function stepsHeadline(you: number, now: number | undefined, later: number | undefined, person: Person): string {
  if (now !== undefined && you >= now) return `You walk more than a typical ${person} your age.`
  if (later !== undefined && you < later) return `You walk less than a typical ${person} of ${LATER_AGE}.`
  return `You walk less than a typical ${person} your age.`
}

/** "3,600 fewer steps a day", rounded to the hundred. */
export function stepsNote(you: number, typical: number): string {
  const gap = Math.round((you - typical) / 100) * 100
  if (gap === 0) return 'About the same'
  return `${formatInt(Math.abs(gap))} ${gap < 0 ? 'fewer' : 'more'} steps a day`
}

/** The headline of the sleep comparison, in minutes a night. */
export function sleepHeadline(you: number, now: number | undefined, person: Person): string {
  if (now === undefined || Math.abs(you - now) < 10) return `You sleep about as long as a typical ${person} your age.`
  return `You sleep ${you < now ? 'less' : 'more'} than a typical ${person} your age.`
}

/** "35 min less a night". */
export function sleepNote(you: number, typical: number): string {
  const gap = Math.round(you - typical)
  if (Math.abs(gap) < 5) return 'About the same'
  return `${Math.abs(gap)} min ${gap < 0 ? 'less' : 'more'} a night`
}
