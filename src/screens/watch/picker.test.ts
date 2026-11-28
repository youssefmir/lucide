import { describe, expect, it } from 'vitest'
import type { MemberListItem } from '../../../server/data/watch-summary.types'
import {
  filterMembers,
  memberFromSearch,
  normalizeMemberId,
  searchWithMember,
  searchWithoutMember,
} from './picker'

const MEMBERS: MemberListItem[] = [
  { id: 'U0123', sex: 'female', ageBand: '60-69', source: 'Garmin' },
  { id: 'U0211', sex: 'male', ageBand: '50-59', source: 'Garmin' },
  { id: 'U0875', sex: 'female', ageBand: '50-59', source: 'Fitbit' },
  { id: 'U1000', sex: 'male', ageBand: '20-29', source: 'Withings' },
]

const ids = (members: MemberListItem[]) => members.map((m) => m.id)

describe('the ?member= parameter', () => {
  it('reads a Thryve member ID, whatever its case', () => {
    expect(memberFromSearch('?member=U0123')).toBe('U0123')
    expect(memberFromSearch('?debug&member=u0875')).toBe('U0875')
  })

  it('ignores anything else', () => {
    expect(memberFromSearch('')).toBeNull()
    expect(memberFromSearch('?member=')).toBeNull()
    expect(memberFromSearch('?member=U123')).toBeNull()
    expect(memberFromSearch('?member=../etc')).toBeNull()
    expect(normalizeMemberId(' u0001 ')).toBe('U0001')
    expect(normalizeMemberId(undefined)).toBeNull()
  })

  it('writes the member into the query string, or takes it out, keeping the rest', () => {
    expect(searchWithMember('', 'U0123')).toBe('?member=U0123')
    expect(searchWithMember('?debug=&member=U0001', 'U0211')).toBe('?debug=&member=U0211')
    expect(searchWithoutMember('?member=U0123')).toBe('')
    expect(searchWithoutMember('?debug=&member=U0123')).toBe('?debug=')
  })
})

describe('filterMembers', () => {
  it('returns everyone for an empty query', () => {
    expect(filterMembers(MEMBERS, '  ')).toEqual(MEMBERS)
  })

  it('finds a member by any part of the ID', () => {
    expect(ids(filterMembers(MEMBERS, '123'))).toEqual(['U0123'])
    expect(ids(filterMembers(MEMBERS, 'u08'))).toEqual(['U0875'])
  })

  it('finds members by sex, age band and watch, every word counting', () => {
    expect(ids(filterMembers(MEMBERS, 'woman'))).toEqual(['U0123', 'U0875'])
    expect(ids(filterMembers(MEMBERS, 'male'))).toEqual(['U0211', 'U1000'])
    expect(ids(filterMembers(MEMBERS, 'woman 50'))).toEqual(['U0875'])
    expect(ids(filterMembers(MEMBERS, 'gar'))).toEqual(['U0123', 'U0211'])
    expect(ids(filterMembers(MEMBERS, 'Fitbit, female'))).toEqual(['U0875'])
    expect(filterMembers(MEMBERS, 'apple')).toEqual([])
  })
})
