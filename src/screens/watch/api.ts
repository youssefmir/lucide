// Reads the watch data from the server: GET /api/members and GET /api/members/:id (server/members.ts).

import { useEffect, useState } from 'react'
import type { MemberDetail, MemberListItem } from '../../../server/data/watch-summary.types'

export class MemberNotFoundError extends Error {
  readonly memberId: string
  constructor(memberId: string) {
    super(`No member ${memberId}`)
    this.memberId = memberId
  }
}

function isMemberDetail(value: unknown): value is MemberDetail {
  const m = value as Partial<MemberDetail> | null
  return (
    typeof m?.id === 'string' &&
    Array.isArray(m.weeklySteps) &&
    Array.isArray(m.weeklySleep) &&
    Array.isArray(m.weekStarts) &&
    typeof m.steps === 'object' &&
    typeof m.sleep === 'object'
  )
}

async function getJson(path: string): Promise<unknown> {
  const response = await fetch(path, { headers: { accept: 'application/json' } })
  if (!response.ok) {
    const error = new Error(`GET ${path}: ${response.status}`)
    ;(error as Error & { status?: number }).status = response.status
    throw error
  }
  return response.json()
}

// One request per member and one for the list, shared by every component. A failed request is
// forgotten, so "Try again" asks the server again.
const memberRequests = new Map<string, Promise<MemberDetail>>()
let listRequest: Promise<MemberListItem[]> | undefined

export function fetchMember(id: string): Promise<MemberDetail> {
  let request = memberRequests.get(id)
  if (!request) {
    request = getJson(`/api/members/${encodeURIComponent(id)}`).then(
      (body) => {
        if (!isMemberDetail(body)) throw new Error(`GET /api/members/${id}: not a member summary`)
        return body
      },
      (error: Error & { status?: number }) => {
        throw error.status === 404 ? new MemberNotFoundError(id) : error
      },
    )
    memberRequests.set(id, request)
    request.catch(() => memberRequests.delete(id))
  }
  return request
}

export function fetchMembers(): Promise<MemberListItem[]> {
  if (!listRequest) {
    const request = getJson('/api/members').then((body) => {
      if (!Array.isArray(body)) throw new Error('GET /api/members: not a list')
      return body as MemberListItem[]
    })
    listRequest = request
    request.catch(() => {
      if (listRequest === request) listRequest = undefined
    })
  }
  return listRequest
}

export interface MemberState {
  /** The member on screen. While another one loads, the previous one stays, dimmed. */
  member: MemberDetail | null
  pending: boolean
  error: Error | null
  retry: () => void
}

export function useMember(id: string, enabled = true): MemberState {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<Omit<MemberState, 'retry'>>({ member: null, pending: true, error: null })

  useEffect(() => {
    if (!enabled) return
    let live = true
    setState((s) => (s.member?.id === id && !s.error ? s : { ...s, pending: true, error: null }))
    fetchMember(id).then(
      (member) => live && setState({ member, pending: false, error: null }),
      (error: Error) => live && setState({ member: null, pending: false, error }),
    )
    return () => {
      live = false
    }
  }, [id, attempt, enabled])

  return enabled
    ? { ...state, retry: () => setAttempt((n) => n + 1) }
    : { member: null, pending: false, error: null, retry: () => {} }
}

export interface MembersState {
  members: MemberListItem[] | null
  error: Error | null
}

/** The list of the 1,000 members, fetched the first time `enabled` is true. */
export function useMembers(enabled: boolean): MembersState {
  const [state, setState] = useState<MembersState>({ members: null, error: null })
  useEffect(() => {
    if (!enabled || state.members) return
    let live = true
    fetchMembers().then(
      (members) => live && setState({ members, error: null }),
      (error: Error) => live && setState({ members: null, error }),
    )
    return () => {
      live = false
    }
  }, [enabled, state.members])
  return state
}
