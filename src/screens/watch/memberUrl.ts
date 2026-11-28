// The ?member=U0123 parameter of the hidden picker: read once per page load, written when the
// picker opens a member, removed on sign-out.

import { useEffect } from 'react'
import { loadCheckup } from '../../state/checkup'
import { useCheckup } from '../../state/CheckupContext'
import { memberFromSearch, searchWithMember, searchWithoutMember } from './picker'

// The check-up saved before this page load. On load, the sign-in switches the check-up to the
// account's member (src/state/AuthContext.tsx), which starts a new one. When ?member= then brings
// back the member of the saved check-up, its levers and results come back from this snapshot.
const savedAtLoad = typeof window === 'undefined' ? null : loadCheckup()
let applied = false

/** Opens the member of ?member= once per page load, after the sign-in has set its own member. */
export function useMemberFromUrl(enabled = true): void {
  const { setMember, setStatuses, setResults, setAnswers } = useCheckup()

  useEffect(() => {
    if (!enabled || applied) return
    const id = memberFromSearch(window.location.search)
    if (!id) return
    // A timeout runs after every effect of this render, the sign-in's included.
    const timer = window.setTimeout(() => {
      if (applied) return
      applied = true
      setMember(id)
      if (savedAtLoad?.memberId === id) {
        const { answers, ...results } = savedAtLoad.results
        setStatuses(savedAtLoad.statuses)
        setResults(results)
        setAnswers(answers)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [enabled, setMember, setStatuses, setResults, setAnswers])
}

function replaceSearch(search: string): void {
  history.replaceState(history.state, '', `${location.pathname}${search}${location.hash}`)
}

/** Keeps the member chosen in the picker in the URL, so a reload opens it again. */
export function rememberMemberInUrl(id: string): void {
  applied = true
  replaceSearch(searchWithMember(location.search, id))
}

/** Drops ?member=, for instance on sign-out, so the next account opens its own member. */
export function forgetMemberInUrl(): void {
  replaceSearch(searchWithoutMember(location.search))
}
