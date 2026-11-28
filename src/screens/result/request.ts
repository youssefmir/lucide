// From the check-up state to the body of POST /api/pathway. Pure functions, no React.
// Only scores, answers turned into numbers, and the member's sex and age band reach the server:
// no audio, no video, no names, no free text.

import { priorityActions, type LeverStatuses } from '../../levers'
import { DEMO_MEMBERS } from '../../members'
import type { Answer, CheckupResults } from '../../state/checkup'
import type { PathwayMember, PathwayRequest, PathwayResults } from '../../../server/pathways'

/** BMI from the height and weight answers (issue 07), when both are there. */
export function bmiFromAnswers(answers: Record<string, Answer>): number | undefined {
  const height = answers.height_cm
  const weight = answers.weight_kg
  if (typeof height !== 'number' || typeof weight !== 'number' || height <= 0) return undefined
  return Math.round((weight / (height / 100) ** 2) * 10) / 10
}

/** PHQ-2 score from its two item scores (issue 07: "phq2_…" answers, 0 to 3 each). */
export function phq2FromAnswers(answers: Record<string, Answer>): number | undefined {
  const items = Object.entries(answers)
    .filter(([key]) => key.startsWith('phq2'))
    .map(([, value]) => value)
  if (items.length !== 2 || !items.every((v): v is number => typeof v === 'number')) return undefined
  return items[0] + items[1]
}

/** The raw results the pathway may use, from the check-up results. */
export function pathwayResults(results: CheckupResults): PathwayResults {
  const out: PathwayResults = {
    hearingSrt: results.hearingSrt,
    visionLogMar: results.visionLogMar,
    dailySteps: results.dailySteps,
    pm25Mean: results.pm25Mean,
    bmi: bmiFromAnswers(results.answers),
    phq2: phq2FromAnswers(results.answers),
  }
  for (const key of Object.keys(out) as (keyof PathwayResults)[]) {
    if (out[key] === undefined) delete out[key]
  }
  return out
}

/** Sex and age band of the demo members. Other members go without: the plan doesn't need them. */
export function memberOf(memberId: string): PathwayMember {
  const demo = DEMO_MEMBERS.find((m) => m.memberId === memberId)
  return demo ? { sex: demo.sex, ageBand: demo.ageBand } : {}
}

export function buildPathwayRequest(checkup: {
  memberId: string
  statuses: LeverStatuses
  results: CheckupResults
}): PathwayRequest {
  return {
    member: memberOf(checkup.memberId),
    statuses: checkup.statuses,
    priorityActions: priorityActions(checkup.statuses),
    results: pathwayResults(checkup.results),
  }
}
