// Placeholder from issue 01. Issue 03 serves the real summary from server/data/watch-summary.json.

import { Hono } from 'hono'

export interface MemberListItem {
  id: string
  sex: 'male' | 'female'
  ageBand: string
  source: string
}

const PLACEHOLDER: MemberListItem[] = [
  { id: 'U0211', sex: 'male', ageBand: '50-59', source: 'Garmin' },
  { id: 'U0875', sex: 'female', ageBand: '50-59', source: 'Fitbit' },
]

export const members = new Hono()
  .get('/', (c) => c.json(PLACEHOLDER))
  .get('/:id', (c) => {
    const member = PLACEHOLDER.find((m) => m.id === c.req.param('id'))
    if (!member) return c.json({ error: 'Unknown member' }, 404)
    return c.json({ ...member, placeholder: true })
  })
