// The 14 modifiable risk factors for dementia, and how Lucide ranks them.
//
// Source: Livingston G, et al. "Dementia prevention, intervention, and care:
// 2024 report of the Lancet standing Commission". The Lancet 2024; 404: 572-628,
// table 1, p. 594. https://doi.org/10.1016/S0140-6736(24)01296-0
// (docs/FACTS.md, section 1). The shares are weighted population attributable
// fractions: a lever's share of dementia cases, never a personal risk.
//
// Shared module: final after issue 01, read-only for the other issues.

export type LeverId =
  | 'hearing'
  | 'ldl'
  | 'isolation'
  | 'education'
  | 'depression'
  | 'tbi'
  | 'pollution'
  | 'inactivity'
  | 'smoking'
  | 'diabetes'
  | 'vision'
  | 'hypertension'
  | 'obesity'
  | 'alcohol'

/** green: fine. orange: act on it. unknown: not filled in, or "I don't know". */
export type LeverStatus = 'green' | 'orange' | 'unknown'

/** Midlife is 18 to 65 in the 2024 report, late life over 65. */
export type LifeStage = 'early life' | 'midlife' | 'late life'

/** Where Lucide gets the lever from. */
export type LeverInput = 'hearing test' | 'vision test' | 'watch' | 'questionnaire' | 'air quality'

export interface Lever {
  id: LeverId
  /** The label of the Lancet table. */
  label: string
  /** Weighted population attributable fraction, in % of dementia cases. */
  share: number
  lifeStage: LifeStage
  /** The publication the share comes from. */
  source: string
  /** How Lucide fills the lever in. */
  input: LeverInput
}

export const LANCET_2024 =
  'Livingston et al., Lancet Commission on dementia 2024, table 1 (doi:10.1016/S0140-6736(24)01296-0)'

/** Ordered by share, largest first, as on the circle. */
export const LEVERS: readonly Lever[] = [
  { id: 'hearing', label: 'Hearing loss', share: 7.0, lifeStage: 'midlife', source: LANCET_2024, input: 'hearing test' },
  { id: 'ldl', label: 'High LDL cholesterol', share: 6.9, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'isolation', label: 'Social isolation', share: 4.6, lifeStage: 'late life', source: LANCET_2024, input: 'questionnaire' },
  { id: 'education', label: 'Less education', share: 4.5, lifeStage: 'early life', source: LANCET_2024, input: 'questionnaire' },
  { id: 'depression', label: 'Depression', share: 3.0, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'tbi', label: 'Traumatic brain injury', share: 2.9, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'pollution', label: 'Air pollution', share: 2.6, lifeStage: 'late life', source: LANCET_2024, input: 'air quality' },
  { id: 'inactivity', label: 'Physical inactivity', share: 2.4, lifeStage: 'midlife', source: LANCET_2024, input: 'watch' },
  { id: 'smoking', label: 'Smoking', share: 2.3, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'diabetes', label: 'Diabetes', share: 2.3, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'vision', label: 'Untreated vision loss', share: 2.2, lifeStage: 'late life', source: LANCET_2024, input: 'vision test' },
  { id: 'hypertension', label: 'Hypertension', share: 2.2, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'obesity', label: 'Obesity', share: 1.4, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
  { id: 'alcohol', label: 'Excessive alcohol', share: 1.0, lifeStage: 'midlife', source: LANCET_2024, input: 'questionnaire' },
]

export const LEVER_IDS: readonly LeverId[] = LEVERS.map((l) => l.id)

/** 45.3 % of dementia cases, shown as 45 %. */
export const TOTAL_SHARE = 45.3

export type LeverStatuses = Record<LeverId, LeverStatus>

export function getLever(id: LeverId): Lever {
  const lever = LEVERS.find((l) => l.id === id)
  if (!lever) throw new Error(`Unknown lever: ${id}`)
  return lever
}

export function isLeverId(value: unknown): value is LeverId {
  return typeof value === 'string' && (LEVER_IDS as readonly string[]).includes(value)
}

/** Every lever unknown: the grey circle of the Welcome screen. */
export function initialStatuses(): LeverStatuses {
  return Object.fromEntries(LEVER_IDS.map((id) => [id, 'unknown'])) as LeverStatuses
}

/**
 * The 3 priority actions: the orange levers by share, then the unknown ones by
 * share. Green levers never appear. Ties keep the order of LEVERS.
 */
export function priorityActions(statuses: Partial<LeverStatuses>, count = 3): LeverId[] {
  const byShare = [...LEVERS].sort((a, b) => b.share - a.share)
  const status = (id: LeverId): LeverStatus => statuses[id] ?? 'unknown'
  const orange = byShare.filter((l) => status(l.id) === 'orange')
  const unknown = byShare.filter((l) => status(l.id) === 'unknown')
  return [...orange, ...unknown].slice(0, count).map((l) => l.id)
}
