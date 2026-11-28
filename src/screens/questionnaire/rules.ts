/**
 * Questionnaire rules: how each answer sets its lever (spec, "Rules in code"; issue 07).
 * All provisional, to review with an Alan doctor (issue 12).
 */
import type { LeverId, LeverStatus } from './adapter'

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

/** The levers answered with one tap: Yes, No or I don't know. */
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

export type Answer = 'yes' | 'no' | 'unknown'

/** One PHQ-2 item: 0 not at all, 1 several days, 2 more than half the days, 3 nearly every day. */
export type Phq2Item = 0 | 1 | 2 | 3

export interface QuestionnaireAnswers {
  yesNo: Partial<Record<YesNoLeverId, Answer>>
  /** The two PHQ-2 items, or `declined` for "I'd rather not say". */
  phq2: { interest?: Phq2Item; down?: Phq2Item; declined?: boolean }
  /** Height in cm and weight in kg, or `declined` for "I'd rather not say". */
  body: { heightCm?: number; weightKg?: number; declined?: boolean }
}

export const EMPTY_ANSWERS: QuestionnaireAnswers = { yesNo: {}, phq2: {}, body: {} }

/** PHQ-2 cut-off: a score of 3 or more out of 6 (Kroenke, Spitzer, Williams, Medical Care 2003). */
export const PHQ2_CUTOFF = 3

/** Obesity: a BMI of 30 kg/m² or more (WHO definition). */
export const BMI_OBESITY = 30

/**
 * Excessive alcohol: more than 21 UK units a week (Lancet Commission 2024, docs/FACTS.md,
 * section 1), about 2 to 3 drinks a day. It is in the question, so "yes" is orange.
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

/** "Yes" to the risk question is orange, "No" is green, "I don't know" or no answer is unknown. */
export function yesNoStatus(answer: Answer | undefined): LeverStatus {
  if (answer === 'yes') return 'orange'
  if (answer === 'no') return 'green'
  return 'unknown'
}

/** The PHQ-2 score, 0 to 6, or null until both items are answered. */
export function phq2Score(phq2: QuestionnaireAnswers['phq2']): number | null {
  if (phq2.declined || phq2.interest === undefined || phq2.down === undefined) return null
  return phq2.interest + phq2.down
}

export function depressionStatus(phq2: QuestionnaireAnswers['phq2']): LeverStatus {
  const score = phq2Score(phq2)
  if (score === null) return 'unknown'
  return score >= PHQ2_CUTOFF ? 'orange' : 'green'
}

/** BMI in kg/m², rounded to 0.1 as shown on screen, or null if a value is missing or implausible. */
export function bmi(body: QuestionnaireAnswers['body']): number | null {
  const { heightCm, weightKg, declined } = body
  if (declined || heightCm === undefined || weightKg === undefined) return null
  if (heightCm < HEIGHT_CM.min || heightCm > HEIGHT_CM.max) return null
  if (weightKg < WEIGHT_KG.min || weightKg > WEIGHT_KG.max) return null
  const metres = heightCm / 100
  return Math.round((weightKg / (metres * metres)) * 10) / 10
}

export function obesityStatus(body: QuestionnaireAnswers['body']): LeverStatus {
  const value = bmi(body)
  if (value === null) return 'unknown'
  return value >= BMI_OBESITY ? 'orange' : 'green'
}

export function leverStatus(lever: QuestionnaireLeverId, answers: QuestionnaireAnswers): LeverStatus {
  if (lever === 'depression') return depressionStatus(answers.phq2)
  if (lever === 'obesity') return obesityStatus(answers.body)
  return yesNoStatus(answers.yesNo[lever])
}

/** The status of all 10 questionnaire levers. Unanswered levers are unknown. */
export function questionnaireStatuses(answers: QuestionnaireAnswers): Record<QuestionnaireLeverId, LeverStatus> {
  const entries = QUESTIONNAIRE_LEVERS.map((lever) => [lever, leverStatus(lever, answers)] as const)
  return Object.fromEntries(entries) as Record<QuestionnaireLeverId, LeverStatus>
}

/** Whether the member has given an answer on a card, "I don't know" included. */
export function isAnswered(lever: QuestionnaireLeverId, answers: QuestionnaireAnswers): boolean {
  if (lever === 'depression') {
    const { declined, interest, down } = answers.phq2
    return !!declined || (interest !== undefined && down !== undefined)
  }
  if (lever === 'obesity') return !!answers.body.declined || bmi(answers.body) !== null
  return answers.yesNo[lever] !== undefined
}

export function answeredCount(answers: QuestionnaireAnswers): number {
  return QUESTIONNAIRE_LEVERS.filter((lever) => isAnswered(lever, answers)).length
}

/** The checks to suggest: LDL, diabetes or blood pressure left unknown. */
export function checksToDo(
  statuses: Partial<Record<LeverId, LeverStatus>>,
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
