/**
 * Everything the questionnaire needs from the shared code of issue 01
 * (`src/levers.ts` and the check-up state), in one file.
 *
 * Issue 01 had not landed when this was written, so the block below is a stand-in that
 * follows the API issue 01 describes: the lever ids, `LeverStatus`, each lever's label and
 * share, and a check-up state holding the lever statuses and the raw results. To wire the
 * real thing, replace the stand-in and keep the exports: `LeverId`, `LeverStatus`,
 * `leverLabel`, `leverShare`, `useQuestionnaireState`.
 */
import { useSyncExternalStore } from 'react'
import type { QuestionnaireAnswers, QuestionnaireLeverId } from './rules'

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

export type LeverStatus = 'green' | 'orange' | 'unknown'

export interface QuestionnaireState {
  /** The answers saved in the check-up, to show them again when the member comes back. */
  saved: QuestionnaireAnswers | undefined
  /** Stores the raw answers and sets the 10 questionnaire levers. */
  save: (answers: QuestionnaireAnswers, statuses: Record<QuestionnaireLeverId, LeverStatus>) => void
}

// --- Stand-in for src/levers.ts of issue 01 ----------------------------------------------------

/** Lancet Commission 2024, table 1 (docs/FACTS.md, section 1): label and share of dementia cases, in %. */
const LEVERS: Record<LeverId, { label: string; share: number }> = {
  hearing: { label: 'Hearing loss', share: 7.0 },
  ldl: { label: 'High LDL cholesterol', share: 6.9 },
  isolation: { label: 'Social isolation', share: 4.6 },
  education: { label: 'Less education', share: 4.5 },
  depression: { label: 'Depression', share: 3.0 },
  tbi: { label: 'Traumatic brain injury', share: 2.9 },
  pollution: { label: 'Air pollution', share: 2.6 },
  inactivity: { label: 'Physical inactivity', share: 2.4 },
  smoking: { label: 'Smoking', share: 2.3 },
  diabetes: { label: 'Diabetes', share: 2.3 },
  vision: { label: 'Untreated vision loss', share: 2.2 },
  hypertension: { label: 'Hypertension', share: 2.2 },
  obesity: { label: 'Obesity', share: 1.4 },
  alcohol: { label: 'Excessive alcohol', share: 1.0 },
}

export function leverLabel(id: LeverId): string {
  return LEVERS[id].label
}

export function leverShare(id: LeverId): number {
  return LEVERS[id].share
}

// --- Stand-in for the check-up context of issue 01 -------------------------------------------

interface Snapshot {
  answers: QuestionnaireAnswers | undefined
  statuses: Partial<Record<LeverId, LeverStatus>>
}

let snapshot: Snapshot = { answers: undefined, statuses: {} }
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function save(answers: QuestionnaireAnswers, statuses: Record<QuestionnaireLeverId, LeverStatus>) {
  snapshot = { answers, statuses: { ...snapshot.statuses, ...statuses } }
  listeners.forEach((listener) => listener())
}

export function useQuestionnaireState(): QuestionnaireState {
  const current = useSyncExternalStore(subscribe, () => snapshot)
  return { saved: current.answers, save }
}
