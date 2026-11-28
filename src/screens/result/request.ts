// From the check-up state to the body of POST /api/pathway. Pure functions, no React.
// Only scores, answers turned into numbers, and the member's sex and age band reach the server:
// no audio, no video, no names, no free text.

import { priorityActions, type LeverStatuses } from '../../levers'
import { DEMO_MEMBERS } from '../../members'
import type { CheckupResults } from '../../state/checkup'
import type { PathwayMember, PathwayRequest, PathwayResults } from '../../../server/pathways'
import { bmi, phq2Score } from '../questionnaire/rules'

/** The raw results the pathway may use, from the check-up results. BMI and PHQ-2 as issue 07 computes them. */
export function pathwayResults(results: CheckupResults): PathwayResults {
  const out: PathwayResults = {
    hearingSrt: results.hearingSrt,
    visionLogMar: results.visionLogMar,
    dailySteps: results.dailySteps,
    pm25Mean: results.pm25Mean,
    bmi: bmi(results.answers) ?? undefined,
    phq2: phq2Score(results.answers) ?? undefined,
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
