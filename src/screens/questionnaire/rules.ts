/**
 * Questionnaire rules: how each answer sets its lever (spec, "Rules in code"; issue 07).
 * All provisional, to review with an Alan doctor (issue 12).
 *
 * Answers live in the check-up state (`results.answers`), keyed by question id: the lever id
 * for a one-tap question ("smoking": "no"), and the keys of ANSWER_KEYS for the others.
 */
import type { LeverId, LeverStatus, LeverStatuses } from '../../levers'
import type { Answer } from '../../state/checkup'
import { pressureFollowUp, readHomePressure } from '../prevention/rules'

export type Answers = Record<string, Answer>

/** The 10 levers the questionnaire fills, in the order of the cards (by share, as on the circle). */
export const QUESTIONNAIRE_LEVERS = [
  'ldl',
  'isolation',
  'education',
  'depression',
  'tbi',
  'smoking',
  'diabetes',
  'hypertension',
  'obesity',
  'alcohol',
] as const satisfies readonly LeverId[]

export type QuestionnaireLeverId = (typeof QUESTIONNAIRE_LEVERS)[number]

/** The levers answered with one tap: Yes, No or I don't know. Their answer key is the lever id. */
export const YES_NO_LEVERS = [
  'ldl',
  'isolation',
  'education',
  'tbi',
  'smoking',
  'diabetes',
  'hypertension',
  'alcohol',
] as const satisfies readonly QuestionnaireLeverId[]

export type YesNoLeverId = (typeof YES_NO_LEVERS)[number]

export type Choice = 'yes' | 'no' | 'unknown'

/** One PHQ-2 item: 0 not at all, 1 several days, 2 more than half the days, 3 nearly every day. */
export type Phq2Item = 0 | 1 | 2 | 3

/** Answer keys of the two cards that take more than one tap. A `*_skip` of "yes" is "I'd rather not say". */
export const ANSWER_KEYS = {
  phq2Interest: 'phq2_interest',
  phq2Down: 'phq2_down',
  phq2Skip: 'phq2_skip',
  heightCm: 'height_cm',
  weightKg: 'weight_kg',
  bodySkip: 'body_skip',
} as const

/** PHQ-2 cut-off: a score of 3 or more out of 6 (Kroenke, Spitzer, Williams, Medical Care 2003). */
export const PHQ2_CUTOFF = 3

/** Obesity: a BMI of 30 kg/m² or more (WHO definition). */
export const BMI_OBESITY = 30

/**
 * Excessive alcohol: more than 21 UK units a week (Lancet Commission 2024, docs/FACTS.md,
 * section 1), about 2 to 3 drinks a day. The threshold is in the question, so "yes" is orange.
 */
export const ALCOHOL_UK_UNITS_PER_WEEK = 21

/** Plausible adult ranges. Outside them no BMI is computed and the lever stays unknown. */
export const HEIGHT_CM = { min: 120, max: 230 }
export const WEIGHT_KG = { min: 30, max: 300 }

/**
 * For these three levers "I don't know" becomes a "get it checked" action (issue 07):
 * a blood test, or a blood-pressure check, at a GP (spec, "Care pathways").
 */
export const CHECK_WHEN_UNKNOWN = {
  ldl: 'a blood test',
  diabetes: 'a blood test',
  hypertension: 'a blood-pressure check',
} as const satisfies Partial<Record<QuestionnaireLeverId, string>>

export type CheckLeverId = keyof typeof CHECK_WHEN_UNKNOWN

export function isCheckLever(lever: LeverId): lever is CheckLeverId {
  return lever in CHECK_WHEN_UNKNOWN
}

function get(answers: Answers, key: string): Answer | undefined {
  return Object.hasOwn(answers, key) ? answers[key] : undefined
}

/** "Yes" to the risk question is orange, "No" is green, "I don't know" or no answer is unknown. */
export function yesNoStatus(answer: Answer | undefined): LeverStatus {
  if (answer === 'yes') return 'orange'
  if (answer === 'no') return 'green'
  return 'unknown'
}

export function choiceOf(answers: Answers, lever: YesNoLeverId): Choice | undefined {
  const answer = get(answers, lever)
  return answer === 'yes' || answer === 'no' || answer === 'unknown' ? answer : undefined
}

export function phq2Item(answers: Answers, key: string): Phq2Item | undefined {
  const value = get(answers, key)
  return value === 0 || value === 1 || value === 2 || value === 3 ? value : undefined
}

export function phq2Skipped(answers: Answers): boolean {
  return get(answers, ANSWER_KEYS.phq2Skip) === 'yes'
}

/** The PHQ-2 score, 0 to 6, or null until both items are answered (or when skipped). */
export function phq2Score(answers: Answers): number | null {
  if (phq2Skipped(answers)) return null
  const interest = phq2Item(answers, ANSWER_KEYS.phq2Interest)
  const down = phq2Item(answers, ANSWER_KEYS.phq2Down)
  return interest === undefined || down === undefined ? null : interest + down
}

export function depressionStatus(answers: Answers): LeverStatus {
  const score = phq2Score(answers)
  if (score === null) return 'unknown'
  return score >= PHQ2_CUTOFF ? 'orange' : 'green'
}

export function measureOf(answers: Answers, key: string): number | undefined {
  const value = get(answers, key)
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export function bodySkipped(answers: Answers): boolean {
  return get(answers, ANSWER_KEYS.bodySkip) === 'yes'
}

/** BMI in kg/m², or null if a value is missing, implausible or skipped. */
export function unroundedBmi(answers: Answers): number | null {
  if (bodySkipped(answers)) return null
  const heightCm = measureOf(answers, ANSWER_KEYS.heightCm)
  const weightKg = measureOf(answers, ANSWER_KEYS.weightKg)
  if (heightCm === undefined || weightKg === undefined) return null
  if (heightCm < HEIGHT_CM.min || heightCm > HEIGHT_CM.max) return null
  if (weightKg < WEIGHT_KG.min || weightKg > WEIGHT_KG.max) return null
  const metres = heightCm / 100
  return weightKg / (metres * metres)
}

/** BMI rounded to the precision used on the memory check. */
export function bmi(answers: Answers): number | null {
  const value = unroundedBmi(answers)
  return value === null ? null : Math.round(value * 10) / 10
}

export function obesityStatus(answers: Answers): LeverStatus {
  const value = bmi(answers)
  if (value === null) return 'unknown'
  return value >= BMI_OBESITY ? 'orange' : 'green'
}

export function leverStatus(lever: QuestionnaireLeverId, answers: Answers): LeverStatus {
  if (lever === 'depression') return depressionStatus(answers)
  if (lever === 'obesity') return obesityStatus(answers)
  if (lever === 'hypertension') {
    const pressure = readHomePressure(answers)
    if (pressure && pressureFollowUp(pressure) !== 'routine') return 'orange'
  }
  return yesNoStatus(get(answers, lever))
}

/** The status of the 10 questionnaire levers. Unanswered levers are unknown. */
export function questionnaireStatuses(answers: Answers): Record<QuestionnaireLeverId, LeverStatus> {
  const entries = QUESTIONNAIRE_LEVERS.map((lever) => [lever, leverStatus(lever, answers)] as const)
  return Object.fromEntries(entries) as Record<QuestionnaireLeverId, LeverStatus>
}

/** Whether the member has answered a card, "I don't know" and "I'd rather not say" included. */
export function isAnswered(lever: QuestionnaireLeverId, answers: Answers): boolean {
  if (lever === 'depression') return phq2Skipped(answers) || phq2Score(answers) !== null
  if (lever === 'obesity') return bodySkipped(answers) || bmi(answers) !== null
  return choiceOf(answers, lever) !== undefined
}

export function answeredCount(answers: Answers): number {
  return QUESTIONNAIRE_LEVERS.filter((lever) => isAnswered(lever, answers)).length
}

/** The checks to suggest: LDL, diabetes or blood pressure left unknown. */
export function checksToDo(
  statuses: Partial<LeverStatuses>,
): { lever: CheckLeverId; check: (typeof CHECK_WHEN_UNKNOWN)[CheckLeverId] }[] {
  return (Object.keys(CHECK_WHEN_UNKNOWN) as CheckLeverId[])
    .filter((lever) => (statuses[lever] ?? 'unknown') === 'unknown')
    .map((lever) => ({ lever, check: CHECK_WHEN_UNKNOWN[lever] }))
}

function decimal(text: string): number | undefined {
  const cleaned = text.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return undefined
  return Number(cleaned)
}

/** A height as typed: "175" in cm, or "1.75" / "1,75" in metres. */
export function parseHeightCm(text: string): number | undefined {
  const value = decimal(text)
  if (value === undefined) return undefined
  return value > 0 && value < 3 ? Math.round(value * 100) : value
}

/** A weight in kg as typed: "72", "72.5" or "72,5". */
export function parseWeightKg(text: string): number | undefined {
  return decimal(text)
}
