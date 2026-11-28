import { statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { MemberSummary, WatchSummary } from '../data/watch-summary.types.ts'
import { inactivityStatus } from '../../src/screens/watch/rules.ts'
import { createMemberStore, getMember, members } from './members.ts'

const week = (n: number) => Array.from({ length: n }, (_, i) => i * 100)

const fixtureMember: MemberSummary = {
  id: 'U9001',
  sex: 'female',
  ageBand: '50-59',
  source: 'Garmin',
  daysWithData: 3,
  weeklySteps: week(2),
  weeklySleep: [null, 420],
  steps: { mean: 4000, days: 3, last90: { mean: 4100, days: 3, from: '2025-10-03', to: '2025-12-31' } },
  sleep: { meanMinutes: 420, nights: 1, shortNights: 0 },
  vo2max: null,
}

const fixture: WatchSummary = {
  version: 1,
  year: 2025,
  generatedBy: 'test',
  dataTypes: { steps: 1000, sleepDuration: 2000, vo2max: 3030 },
  weekStarts: ['2024-12-30', '2025-01-06'],
  members: [fixtureMember],
}

describe('createMemberStore', () => {
  const store = createMemberStore(fixture)

  it('lists members with only id, sex, age band and source', () => {
    expect(store.listMembers()).toEqual([{ id: 'U9001', sex: 'female', ageBand: '50-59', source: 'Garmin' }])
  })

  it('gives one member with the calendar of the weeks, whatever the case of the ID', () => {
    expect(store.getMember('u9001')).toEqual({ ...fixtureMember, year: 2025, weekStarts: fixture.weekStarts })
    expect(store.getMember('U0000')).toBeUndefined()
  })
})

describe('the routes, on the public demo summary', () => {
  it('only lists the two illustrative profiles', async () => {
    const res = await members.request('/')
    expect(res.status).toBe(200)
    const list = (await res.json()) as Record<string, unknown>[]
    expect(list.map((profile) => profile.id)).toEqual(['U0211', 'U0875'])
    expect(Object.keys(list[0]).sort()).toEqual(['ageBand', 'id', 'sex', 'source'])
  })

  it('serves a member with sex, age band and the weekly series', async () => {
    const res = await members.request('/U0211')
    expect(res.status).toBe(200)
    const member = (await res.json()) as Record<string, unknown>
    expect(member).toMatchObject({ id: 'U0211', sex: 'male', ageBand: '50-59', source: 'Garmin', year: 2025 })
    expect(member.weeklySteps).toHaveLength(53)
    expect(member.weeklySteps).toContain(null)
    expect(member.weeklySleep).toContain(null)
    expect(member.weekStarts).toHaveLength(53)
  })

  it('answers 404 for an unknown member', async () => {
    expect((await members.request('/U9999')).status).toBe(404)
  })

  it('keeps the summary under 1 MB', () => {
    expect(statSync(new URL('../data/demo-summary.json', import.meta.url)).size).toBeLessThan(1024 * 1024)
  })
})

describe('the inactivity lever of the demo members (issue 03, acceptance)', () => {
  const lever = (id: string) => inactivityStatus(getMember(id)?.steps.last90?.mean)

  it('shows distinct demo readings and omits event members', () => {
    expect(lever('U0211')).toBe('orange')
    expect(lever('U0875')).toBe('green')
    expect(lever('U0948')).toBe('unknown')
  })
})
