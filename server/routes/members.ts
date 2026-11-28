// Serve illustrative demo profiles by default. The local Thryve file is for event development.
//
//   GET /api/members      [{ id, sex, ageBand, source }]
//   GET /api/members/:id  { id, sex, ageBand, source, daysWithData, weeklySteps, weeklySleep,
//                           steps, sleep, vo2max, year, weekStarts }, or 404

import { readFileSync } from 'node:fs'
import { Hono } from 'hono'
import type { MemberDetail, MemberListItem, WatchSummary } from '../data/watch-summary.types.ts'

export type { MemberDetail, MemberListItem } from '../data/watch-summary.types.ts'

export interface MemberStore {
  /** Every member, with only what the hidden picker shows. */
  listMembers(): MemberListItem[]
  /** One member's full summary, or undefined for an unknown ID. IDs are case-insensitive. */
  getMember(id: string): MemberDetail | undefined
}

export function createMemberStore(summary: WatchSummary): MemberStore {
  const byId = new Map(summary.members.map((member) => [member.id, member]))
  const list: MemberListItem[] = summary.members.map(({ id, sex, ageBand, source }) => ({ id, sex, ageBand, source }))
  return {
    listMembers: () => list,
    getMember(id) {
      const member = byId.get(id.trim().toUpperCase())
      return member && { ...member, year: summary.year, weekStarts: summary.weekStarts }
    },
  }
}

const DEMO_FILE = new URL('../data/demo-summary.json', import.meta.url)
const EVENT_FILE = new URL('../data/watch-summary.json', import.meta.url)

let store: MemberStore | undefined

/** The store behind the routes, read from the summary file on first use. */
export function memberStore(): MemberStore {
  const localEventData = process.env.NODE_ENV !== 'production' && process.env.LUCIDE_USE_LOCAL_THYRVE === '1'
  store ??= createMemberStore(JSON.parse(readFileSync(localEventData ? EVENT_FILE : DEMO_FILE, 'utf8')) as WatchSummary)
  return store
}

export function listMembers(): MemberListItem[] {
  return memberStore().listMembers()
}

export function getMember(id: string): MemberDetail | undefined {
  return memberStore().getMember(id)
}

export const members = new Hono()
  .get('/', (c) => c.json(listMembers()))
  .get('/:id', (c) => {
    const member = getMember(c.req.param('id'))
    if (!member) return c.json({ error: 'Unknown member' }, 404)
    return c.json(member)
  })
