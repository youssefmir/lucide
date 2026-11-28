// Times of the two mobility tests by age group, in seconds, and the sentences that compare the
// member with them. Figures and sources: docs/FACTS.md, section 16. An empty table shows no
// comparison.

import { LATER_AGE, type NormTable } from '../../ageNorms'

/**
 * Timed Up and Go: stand up, walk 3 metres at usual pace, turn, walk back, sit down. Left empty on
 * purpose: no single source covers 50 to 59 and 70 with the same protocol (docs/FACTS.md, 16c).
 */
export const TUG_NORMS: NormTable = {
  statistic: 'mean',
  bySex: false,
  male: [],
  female: [],
  citation: '',
}

/** Five chair rises, arms folded, timed to the fifth stand (Warden et al. 2022, docs/FACTS.md, 16b). */
export const CHAIR_NORMS: NormTable = {
  statistic: 'mean',
  bySex: true,
  male: [
    { from: 40, to: 49, value: 8.8 },
    { from: 50, to: 59, value: 9.3 },
    { from: 60, to: 69, value: 9.7 },
    { from: 70, to: 79, value: 11.2 },
  ],
  female: [
    { from: 40, to: 49, value: 9.2 },
    { from: 50, to: 59, value: 10.1 },
    { from: 60, to: 69, value: 9.5 },
    { from: 70, to: 79, value: 10.6 },
  ],
  citation: 'a US clinic sample (Warden et al., Phys Ther 2022)',
}

type Person = 'man' | 'woman' | 'person'

/** The headline: a lower time is better. */
export function mobilityHeadline(you: number, now: number | undefined, later: number | undefined, person: Person): string {
  if (now !== undefined && Math.abs(you - now) < 0.2) return `You were as quick as a typical ${person} your age.`
  if (now !== undefined && you < now) return `You were quicker than a typical ${person} your age.`
  if (later !== undefined && you > later) return `You were slower than a typical ${person} of ${LATER_AGE}.`
  return `You were slower than a typical ${person} your age.`
}

/** "1.4 s slower". */
export function mobilityNote(you: number, typical: number): string {
  const gap = Math.round((you - typical) * 10) / 10
  if (Math.abs(gap) < 0.2) return 'About the same'
  return `${Math.abs(gap).toFixed(1)} s ${gap < 0 ? 'quicker' : 'slower'}`
}
