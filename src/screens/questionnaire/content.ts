/**
 * The questionnaire cards: one per lever, in the order of the circle. Copy follows docs/COPY.md.
 * The shares come from src/levers.ts (Lancet Commission 2024, table 1; docs/FACTS.md, section 1).
 * Alan services named here are all in docs/ALAN.md; who to see follows the spec's care pathways.
 */
import { getLever, type LeverId, type LeverStatus } from '../../levers'
import type { Choice, Phq2Item, QuestionnaireLeverId, YesNoLeverId } from './rules'

interface CardCopy {
  /** Ends the share sentence: "4.6 % of dementia cases are linked to {linkedTo}." */
  linkedTo: string
  /** One line on why it matters. */
  why: string
  /** The fix, shown when the lever turns orange: what to do, who to see, the Alan service. */
  fix?: string
}

export interface YesNoCard extends CardCopy {
  kind: 'yesno'
  lever: YesNoLeverId
  question: string
  /** A precision under the question. */
  note?: string
  /** Shown after "I don't know": how to find out. */
  unknownHint?: string
}

export interface Phq2Card extends CardCopy {
  kind: 'phq2'
  lever: 'depression'
  question: string
  items: readonly { key: 'interest' | 'down'; text: string }[]
}

export interface BodyCard extends CardCopy {
  kind: 'body'
  lever: 'obesity'
  question: string
}

export type Card = YesNoCard | Phq2Card | BodyCard

export const CHOICES: readonly { value: Choice; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unknown', label: "I don't know" },
]

/** The PHQ-2 answer scale, worded as in the questionnaire (Kroenke, Spitzer, Williams 2003). */
export const PHQ2_OPTIONS: readonly { value: Phq2Item; label: string }[] = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
]

export const SKIP_LABEL = "I'd rather not say"

const ASK_FOR_A_BLOOD_TEST = 'Not sure? Book a video consultation at Alan Clinic and ask for a blood test.'

export const CARDS: readonly Card[] = [
  {
    kind: 'yesno',
    lever: 'ldl',
    question: 'Has a doctor told you your cholesterol is high?',
    linkedTo: 'high LDL cholesterol',
    why: "It's the second biggest factor on the list, just behind hearing loss.",
    fix: 'Your GP can help you keep it in check. Book a video consultation at Alan Clinic.',
    unknownHint: ASK_FOR_A_BLOOD_TEST,
  },
  {
    kind: 'yesno',
    lever: 'isolation',
    question: 'Do you see or talk to friends or family less than once a week?',
    linkedTo: 'social isolation',
    why: 'The Lancet Commission counts it after 65, so the friendships you keep up now matter.',
    fix: 'Plan one call or visit a week. If that feels hard, a psychologist at Alan Clinic can help.',
  },
  {
    kind: 'yesno',
    lever: 'education',
    question: 'Did you stop studying before the end of secondary school?',
    linkedTo: 'less education',
    why: 'Schooling is the only early-life factor on the list.',
    fix: 'Keep learning: take a class or pick up a language.',
  },
  {
    kind: 'phq2',
    lever: 'depression',
    question: 'Over the last 2 weeks, how often have you been bothered by the following?',
    items: [
      { key: 'interest', text: 'Little interest or pleasure in doing things' },
      { key: 'down', text: 'Feeling down, depressed, or hopeless' },
    ],
    linkedTo: 'depression',
    why: 'Doctors ask these two questions, called the PHQ-2.',
    fix: 'Thank you for telling us. You can talk to a psychologist through Alan Clinic.',
  },
  {
    kind: 'yesno',
    lever: 'tbi',
    question: 'Have you ever had a head injury that knocked you out?',
    linkedTo: 'traumatic brain injury',
    why: 'A helmet on a bike or on skis protects your head.',
  },
  {
    kind: 'yesno',
    lever: 'smoking',
    question: 'Do you smoke?',
    linkedTo: 'smoking',
    why: 'It counts as a midlife factor, from 18 to 65.',
    fix: 'Ask your GP for help to stop. Alan Clinic can see you by video.',
  },
  {
    kind: 'yesno',
    lever: 'diabetes',
    question: 'Do you have diabetes?',
    linkedTo: 'diabetes',
    why: 'A blood test tells you where you stand.',
    fix: 'Keep up your check-ups with your GP, in person or by video at Alan Clinic.',
    unknownHint: ASK_FOR_A_BLOOD_TEST,
  },
  {
    kind: 'yesno',
    lever: 'hypertension',
    question: 'Has a doctor told you your blood pressure is high?',
    linkedTo: 'hypertension',
    why: 'High blood pressure often has no symptoms, so only a check tells you.',
    fix: 'Your GP can help you bring it down. Book a video consultation at Alan Clinic.',
    unknownHint: 'Not sure? Your GP can check it at your next visit.',
  },
  {
    kind: 'body',
    lever: 'obesity',
    question: 'What are your height and weight?',
    linkedTo: 'obesity',
    why: 'We work out your BMI on this device.',
    fix: "A dietitian can help you make a plan. Chat with one in the nutrition space of the Alan app.",
  },
  {
    kind: 'yesno',
    lever: 'alcohol',
    question: 'Do you drink more than 21 UK units of alcohol a week?',
    note: "That's 3 units a day, or 168 g of pure alcohol a week.",
    linkedTo: 'excessive alcohol',
    why: "It's the Lancet Commission's threshold for drinking too much.",
    fix: 'Talk to your GP about cutting down. Alan Clinic can see you by video.',
  },
]

/** "4.6 %", one decimal as in the Lancet table, with a no-break space. */
export function formatShare(share: number): string {
  return `${share.toFixed(1)} %`
}

/** "4.6 % of dementia cases are linked to social isolation." */
export function shareSentence(lever: LeverId, linkedTo: string): string {
  return `${formatShare(getLever(lever).share)} of dementia cases are linked to ${linkedTo}.`
}

/** The word on a card's status chip. */
export function statusWord(status: LeverStatus, lever: LeverId): string {
  if (status === 'green') return 'Fine'
  if (status === 'orange') return 'Act on it'
  return lever === 'ldl' || lever === 'diabetes' || lever === 'hypertension' ? 'To check' : 'Unknown'
}

/** The anchor of a card, to scroll to the next one. */
export function cardId(lever: QuestionnaireLeverId | 'pollution'): string {
  return `lever-card-${lever}`
}
