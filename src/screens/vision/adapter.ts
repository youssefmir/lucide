// The only file of the vision screen that touches the shared code of issue 01: the lever model
// (src/levers.ts) and the check-up state context. Until the skeleton lands, it holds a stand-in with
// the same shape, so the rest of this folder never changes when it is wired.

import { useCallback, useSyncExternalStore } from 'react'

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

/** The vision lever, as in the spec's table: Lancet Commission 2024, table 1 (docs/FACTS.md, section 1). */
export const VISION_LEVER: { id: LeverId; label: string; share: number } = {
  id: 'vision',
  label: 'Untreated vision loss',
  share: 2.2,
}

export interface VisionResult {
  /** Estimated distance acuity, logMAR, both eyes open at 1 m. */
  logMAR: number
  status: LeverStatus
}

/** What the vision screen reads from and writes to the check-up state. */
export interface VisionCheckup {
  memberId: string | null
  /** The `vision` lever's status in the check-up. */
  status: LeverStatus
  /** The raw vision result, logMAR, if the test was done. */
  logMAR: number | null
  /** Writes a result into the check-up: the `vision` lever's status and the raw logMAR. */
  save: (result: VisionResult) => void
}

// Stand-in for the check-up context, kept in memory for this visit.
let stub: { status: LeverStatus; logMAR: number | null } = { status: 'unknown', logMAR: null }
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useVisionCheckup(): VisionCheckup {
  const state = useSyncExternalStore(subscribe, () => stub)
  const save = useCallback((result: VisionResult) => {
    stub = { status: result.status, logMAR: result.logMAR }
    for (const listener of listeners) listener()
  }, [])
  return { memberId: null, status: state.status, logMAR: state.logMAR, save }
}
