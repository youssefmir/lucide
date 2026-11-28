// Logic of the hidden member picker: the ?member= URL parameter and the search.

import type { MemberListItem } from '../../../server/data/watch-summary.types'

const MEMBER_ID = /^U\d{4}$/

/** Normalizes "u0123" to "U0123"; null for anything that is not a Thryve member ID. */
export function normalizeMemberId(raw: string | null | undefined): string | null {
  const id = (raw ?? '').trim().toUpperCase()
  return MEMBER_ID.test(id) ? id : null
}

/** The member asked for in a query string such as "?member=U0123", or null. */
export function memberFromSearch(search: string): string | null {
  return normalizeMemberId(new URLSearchParams(search).get('member'))
}

/** The query string with `member` set to `id`, keeping the other parameters. */
export function searchWithMember(search: string, id: string): string {
  const params = new URLSearchParams(search)
  params.set('member', id)
  return `?${params.toString()}`
}

/** The query string without `member`: "" when nothing else is left. */
export function searchWithoutMember(search: string): string {
  const params = new URLSearchParams(search)
  params.delete('member')
  const rest = params.toString()
  return rest ? `?${rest}` : ''
}

/** Words a member can be found by. */
function searchTerms(m: MemberListItem): string[] {
  const sexWords = m.sex === 'female' ? ['woman', 'female'] : ['man', 'male']
  return [m.id.toLowerCase(), m.ageBand, ...sexWords, m.source.toLowerCase()]
}

/**
 * Members matching every word of the query. A word matches the start of a term ("50" finds the
 * 50-59 band, "gar" finds Garmin, "wo" finds women), or any part of the ID ("123" finds U0123).
 */
export function filterMembers(members: MemberListItem[], query: string): MemberListItem[] {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean)
  if (words.length === 0) return members
  return members.filter((m) => {
    const terms = searchTerms(m)
    const id = m.id.toLowerCase()
    return words.every((word) => id.includes(word) || terms.some((term) => term.startsWith(word)))
  })
}
