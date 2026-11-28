// The check-up state as a React context, saved to localStorage.
// Shared module: final after issue 01, read-only for the other issues.
//
//   const { memberId, statuses, results, setStatus, setResults, setAnswers, reset } = useCheckup()

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PreventionNote, PreventionTopic } from './preventionNotes'
import type { LeverId, LeverStatus, LeverStatuses } from '../levers'
import {
  initialCheckup,
  loadCheckup,
  saveCheckup,
  withAnswers,
  withMember,
  withPreventionNote,
  withResults,
  withStatus,
  withStatuses,
  type Answer,
  type CheckupResults,
  type CheckupState,
} from './checkup'

export interface Checkup extends CheckupState {
  setMember: (memberId: string) => void
  setStatus: (id: LeverId, status: LeverStatus) => void
  setStatuses: (statuses: Partial<LeverStatuses>) => void
  setResults: (results: Partial<Omit<CheckupResults, 'answers'>>) => void
  setAnswers: (answers: Record<string, Answer>) => void
  setPreventionNote: (topic: PreventionTopic, note: PreventionNote | null) => void
  /** Starts the check-up again for the same member. */
  reset: () => void
}

const CheckupContext = createContext<Checkup | null>(null)

export function CheckupProvider({ children, initial }: { children: ReactNode; initial?: CheckupState }) {
  const [state, setState] = useState<CheckupState>(() => initial ?? loadCheckup())

  useEffect(() => {
    saveCheckup(state)
  }, [state])

  const setMember = useCallback((id: string) => setState((s) => withMember(s, id)), [])
  const setStatus = useCallback((id: LeverId, status: LeverStatus) => setState((s) => withStatus(s, id, status)), [])
  const setStatuses = useCallback((statuses: Partial<LeverStatuses>) => setState((s) => withStatuses(s, statuses)), [])
  const setResults = useCallback(
    (results: Partial<Omit<CheckupResults, 'answers'>>) => setState((s) => withResults(s, results)),
    [],
  )
  const setAnswers = useCallback((answers: Record<string, Answer>) => setState((s) => withAnswers(s, answers)), [])
  const setPreventionNote = useCallback((topic: PreventionTopic, note: PreventionNote | null) => {
    const savedAt = Date.now()
    setState((state) => withPreventionNote(state, topic, note, savedAt))
  }, [])
  const reset = useCallback(() => setState((s) => initialCheckup(s.memberId)), [])

  const value = useMemo<Checkup>(
    () => ({ ...state, setMember, setStatus, setStatuses, setResults, setAnswers, setPreventionNote, reset }),
    [state, setMember, setStatus, setStatuses, setResults, setAnswers, setPreventionNote, reset],
  )

  return <CheckupContext.Provider value={value}>{children}</CheckupContext.Provider>
}

export function useCheckup(): Checkup {
  const checkup = useContext(CheckupContext)
  if (!checkup) throw new Error('useCheckup must be used inside <CheckupProvider>')
  return checkup
}
