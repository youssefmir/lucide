/**
 * The questionnaire cards: one per lever, answered in one tap, in the order of the circle.
 * The shares come from the lever model (Lancet Commission 2024, table 1; docs/FACTS.md,
 * section 1). The only Alan services named are in docs/ALAN.md.
 */
import { leverShare } from './adapter'
import type { Answer, Phq2Item, QuestionnaireLeverId, YesNoLeverId } from './rules'

interface CardCopy {
  /** Ends the share sentence: "4.6 % of dementia cases are linked to {linkedTo}." */
  linkedTo: string
  /** One line on why it matters. */
  why: string
}

export interface YesNoCard extends CardCopy {
  kind: 'yesno'
  lever: YesNoLeverId
  question: string
  /** A precision under the question. */
  note?: string
  /** Shown after "I don't know": the check that tells you. */
  unknownHint?: string
}

export interface Phq2Card extends CardCopy {
  kind: 'phq2'
  lever: 'depression'
  question: string
  items: readonly { key: 'interest' | 'down'; text: string }[]
  /** Shown when the score is 3 or more. */
  orangeHint: string
}

export interface BodyCard extends CardCopy {
  kind: 'body'
  lever: 'obesity'
  question: string
}

export type Card = YesNoCard | Phq2Card | BodyCard

export const ANSWERS: readonly { value: Answer; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unknown', label: "I don't know" },
]

/** PHQ-2 answer scale (Kroenke, Spitzer, Williams 2003). */
export const PHQ2_OPTIONS: readonly { value: Phq2Item; label: string }[] = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
]

const BLOOD_TEST_HINT = 'Not sure? A blood test tells you. Book a video consultation at Alan Clinic to ask for one.'

export const CARDS: readonly Card[] = [
  {
    kind: 'yesno',
    lever: 'ldl',
    question: 'Has a doctor told you your cholesterol is high?',
    linkedTo: 'high LDL cholesterol',
    why: 'Together with hearing loss, it is the biggest lever on the list.',
    unknownHint: BLOOD_TEST_HINT,
  },
  {
    kind: 'yesno',
    lever: 'isolation',
    question: 'Do you see or talk to friends or family less than once a week?',
    linkedTo: 'social isolation',
    why: 'The Lancet counts it after 65, so the friendships you keep up now matter.',
  },
  {
    kind: 'yesno',
    lever: 'education',
    question: 'Did you stop studying before the end of secondary school?',
    linkedTo: 'less education',
    why: "Schooling is an early-life lever: you can't redo it, but you can keep learning.",
  },
  {
    kind: 'phq2',
    lever: 'depression',
    question: 'Over the last 2 weeks, how often have you been bothered by these?',
    items: [
      { key: 'interest', text: 'Little interest or pleasure in doing things' },
      { key: 'down', text: 'Feeling down, depressed or hopeless' },
    ],
    linkedTo: 'depression',
    why: 'Two short questions doctors use (the PHQ-2). Depression can be treated.',
    orangeHint: 'Thank you for telling us. A psychologist can help, and you can reach one through Alan Clinic.',
  },
  {
    kind: 'yesno',
    lever: 'tbi',
    question: 'Have you ever had a head injury that knocked you out?',
    linkedTo: 'traumatic brain injury',
    why: "You can't undo an old injury, but a helmet protects your head next time.",
  },
  {
    kind: 'yesno',
    lever: 'smoking',
    question: 'Do you smoke?',
    linkedTo: 'smoking',
    why: 'A midlife lever, so now is when it counts. Your GP can help you quit.',
  },
  {
    kind: 'yesno',
    lever: 'diabetes',
    question: 'Do you have diabetes?',
    linkedTo: 'diabetes',
    why: 'A midlife lever, and a blood test tells you where you stand.',
    unknownHint: BLOOD_TEST_HINT,
  },
  {
    kind: 'yesno',
    lever: 'hypertension',
    question: 'Has a doctor told you your blood pressure is high?',
    linkedTo: 'hypertension',
    why: 'High blood pressure often has no symptoms: only a check tells you.',
    unknownHint: 'Not sure? A quick blood-pressure check at your GP tells you.',
  },
  {
    kind: 'body',
    lever: 'obesity',
    question: 'Your height and weight',
    linkedTo: 'obesity',
    why: 'A midlife lever, measured by your BMI. We work it out right here.',
  },
  {
    kind: 'yesno',
    lever: 'alcohol',
    question: 'Do you drink more than 2 to 3 drinks a day on average?',
    note: 'That is more than 21 UK units a week.',
    linkedTo: 'excessive alcohol',
    why: 'It is the threshold the Lancet Commission uses.',
  },
]

/** "4.6 %", one decimal as in the Lancet table, with a no-break space. */
export function formatShare(share: number): string {
  return `${share.toFixed(1)} %`
}

/** "4.6 % of dementia cases are linked to social isolation." */
export function shareSentence(lever: QuestionnaireLeverId | 'pollution', linkedTo: string): string {
  return `${formatShare(leverShare(lever))} of dementia cases are linked to ${linkedTo}.`
}

export function cardId(lever: QuestionnaireLeverId | 'pollution'): string {
  return `lever-card-${lever}`
}
