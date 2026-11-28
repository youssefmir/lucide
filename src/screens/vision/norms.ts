// Distance acuity by age group, in logMAR, and the sentences that compare the member with it.
// Figures and sources: docs/FACTS.md, section 16. An empty table shows no comparison.
//
// The chart stops at 10/10 (acuity.ts), so a norm better than 10/10 is read as 10/10: a member at
// the top of the chart reads "as sharply as", never "less sharply" because of the chart's limit.

import { LATER_AGE, type NormTable } from '../../ageNorms'
import { tenths } from './acuity'

/** Binocular logMAR in healthy eyes, with the person's own correction (docs/FACTS.md, 16d). */
const HEALTHY_EYES = [
  { from: 40, to: 49, value: -0.08 },
  { from: 50, to: 59, value: -0.04 },
  { from: 60, to: 69, value: -0.04 },
  { from: 70, to: 87, value: 0.04 },
]

export const ACUITY_NORMS: NormTable = {
  statistic: 'mean',
  bySex: false,
  male: HEALTHY_EYES,
  female: HEALTHY_EYES,
  citation: 'people with healthy eyes, both eyes open (Peñaloza & Kwon, IOVS 2025)',
}

/** Tenths on the chart's scale, at most 10. */
export const chartTenths = (logMAR: number) => Math.min(10, tenths(logMAR))

/** "8/10", "12.5/10" never shows: the scale stops at 10. */
export const formatChartTenths = (t: number) => `${Number.isInteger(t) ? t : t.toFixed(1)}/10`

type Person = 'man' | 'woman' | 'person'

/** The headline, from tenths on the chart's scale. */
export function acuityHeadline(you: number, now: number | undefined, later: number | undefined, person: Person): string {
  if (now !== undefined && you >= now) return `You see as sharply as a typical ${person} your age.`
  if (later !== undefined && you < later) return `You see less sharply than a typical ${person} of ${LATER_AGE}.`
  return `You see less sharply than a typical ${person} your age.`
}

/** "2 lines below", in lines of the chart (0.1 logMAR each), from tenths. */
export function acuityNote(you: number, typical: number): string {
  const lines = Math.round(Math.log10(you / typical) * 10)
  if (lines === 0) return 'Same line'
  const n = Math.abs(lines)
  return `${n} ${n === 1 ? 'line' : 'lines'} ${lines < 0 ? 'below' : 'above'}`
}
