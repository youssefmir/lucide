// The hearing test's link to the shared code of issue 01: the lever model (src/levers.ts) and the
// check-up state (src/state/CheckupContext.tsx). The rest of this folder imports from here.
import { useCallback } from 'react'
import { getLever, type LeverStatus } from '../../levers'
import { useCheckup } from '../../state/CheckupContext'

export type { LeverId, LeverStatus } from '../../levers'

/** The hearing lever: 7.0 % of dementia cases (Lancet Commission 2024, table 1). */
export const HEARING_LEVER = getLever('hearing')

/** A finished run of the hearing test. */
export interface HearingResult {
  /** Speech reception threshold, dB SNR. Lower is better. */
  srt: number
  /** The `hearing` lever status that rules.ts gives this SRT. */
  status: LeverStatus
}

/** The hearing part of the check-up: the lever status, the saved SRT, and a way to save a run. */
export function useHearingCheckup() {
  const { memberId, statuses, results, setStatus, setResults } = useCheckup()
  const save = useCallback(
    ({ srt, status }: HearingResult) => {
      setResults({ hearingSrt: srt })
      setStatus('hearing', status)
    },
    [setResults, setStatus],
  )
  return { memberId, status: statuses.hearing, srt: results.hearingSrt ?? null, save }
}
