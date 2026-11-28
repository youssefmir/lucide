// Age norms shared by the tests: a table of typical results by age group, and the member's age
// and sex to read it with. Each test keeps its own table, with its source, next to its rules.

/** The older age every comparison looks ahead to, as the hearing simulator does. */
export const LATER_AGE = 70

type Sex = 'male' | 'female'

/** The typical result for people aged `from` to `to` inclusive. */
export interface AgeNorm {
  from: number
  to: number
  value: number
}

/** A sourced table of norms. Every figure in it is in docs/FACTS.md. */
export interface NormTable {
  /** What the source gives: the word the screen uses ("Median", "Average"). */
  statistic: 'median' | 'mean'
  /** False when the source gives one table for men and women together. */
  bySex: boolean
  male: readonly AgeNorm[]
  female: readonly AgeNorm[]
  /** For the caption: "NHANES 2005-2006 (Tudor-Locke et al., 2009)". */
  citation: string
}

export function tableFor(table: NormTable, sex: Sex): readonly AgeNorm[] {
  return sex === 'female' ? table.female : table.male
}

/** "men", "women", or "people" when the source doesn't split them. */
export function peopleWord(table: NormTable, sex: Sex): string {
  if (!table.bySex) return 'people'
  return sex === 'female' ? 'women' : 'men'
}

/** "man", "woman", or "person" when the source doesn't split them. */
export function personWord(table: NormTable, sex: Sex): 'man' | 'woman' | 'person' {
  if (!table.bySex) return 'person'
  return sex === 'female' ? 'woman' : 'man'
}

/** "Median for men that age", "Average for people that age". */
export function typicalLegend(table: NormTable, sex: Sex): string {
  return `${table.statistic === 'median' ? 'Median' : 'Average'} for ${peopleWord(table, sex)} that age`
}

/** "Medians from NHANES 2005-2006 (Tudor-Locke et al., 2009)." */
export function normCaption(table: NormTable): string {
  return `${table.statistic === 'median' ? 'Medians' : 'Averages'} from ${table.citation}.`
}

/** The norm whose age group holds `age`, or undefined when the table doesn't cover it. */
export function normAt(table: readonly AgeNorm[], age: number): AgeNorm | undefined {
  const whole = Math.floor(age)
  return table.find((norm) => whole >= norm.from && whole <= norm.to)
}

/** "50 to 59", "80 and over" for an open-ended last group. */
export function groupLabel(norm: AgeNorm): string {
  return norm.to >= 120 ? `${norm.from} and over` : `${norm.from} to ${norm.to}`
}

/**
 * The rows of a comparison: the member's age group, then LATER_AGE's group when it is a
 * different one. The member's own result is the same on both rows: only the norm moves.
 */
export interface NormRow {
  kind: 'now' | 'later'
  label: string
  typical: number
  you: number
  norm: AgeNorm
}

export function comparisonRows(table: readonly AgeNorm[], age: number, you: number): NormRow[] {
  const now = normAt(table, age)
  const later = normAt(table, LATER_AGE)
  const rows: NormRow[] = []
  if (now) rows.push({ kind: 'now', label: 'Your age', typical: now.value, you, norm: now })
  if (later && later !== now && age < LATER_AGE) {
    rows.push({ kind: 'later', label: `At ${LATER_AGE}`, typical: later.value, you, norm: later })
  }
  return rows
}

/** The typical value of the row of that kind, if there is one. */
export const typicalOf = (rows: readonly NormRow[], kind: NormRow['kind']) => rows.find((row) => row.kind === kind)?.typical
