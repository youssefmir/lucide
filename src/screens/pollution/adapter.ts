/**
 * Everything the air pollution card needs from the shared code of issue 01
 * (`src/levers.ts` and the check-up state), in one file.
 *
 * Issue 01 had not landed when this was written, so the block below is a stand-in that
 * follows the API issue 01 describes: `LeverStatus`, the lever shares, and a check-up
 * state holding the lever statuses and the raw results. To wire the real thing, replace
 * the stand-in and keep the three exports: `LeverStatus`, `POLLUTION_SHARE`, `usePollutionState`.
 */
import { useSyncExternalStore } from 'react'
import type { PollutionReading } from './airQuality'

export type LeverStatus = 'green' | 'orange' | 'unknown'

/** Lancet Commission 2024, table 1 (docs/FACTS.md, section 1): air pollution, a late-life factor, in %. */
export const POLLUTION_SHARE = 2.6

export interface PollutionState {
  /** The reading saved in the check-up, to show it again when the member comes back. */
  saved: PollutionReading | undefined
  /** Sets the `pollution` lever and stores the raw reading. */
  save: (status: LeverStatus, reading: PollutionReading) => void
}

// --- Stand-in for the check-up context of issue 01 -------------------------------------

interface Snapshot {
  status: LeverStatus
  reading: PollutionReading | undefined
}

let snapshot: Snapshot = { status: 'unknown', reading: undefined }
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function save(status: LeverStatus, reading: PollutionReading) {
  snapshot = { status, reading }
  listeners.forEach((listener) => listener())
}

export function usePollutionState(): PollutionState {
  const current = useSyncExternalStore(subscribe, () => snapshot)
  return { saved: current.reading, save }
}
