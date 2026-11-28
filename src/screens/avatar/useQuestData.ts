// The days behind today's quest: the member's own watch when they connected one (GET /api/thryve/days),
// else the Thryve data profile linked to the member (GET /api/thryve-profile/:memberId), else the
// weekly means of the Thryve dataset summary.

import { useEffect, useState } from 'react'
import { DEMO_MEMBERS } from '../../members'
import { fetchMember } from '../watch/api'
import type { Build } from './avatarAsset'
import type { DayValue } from './quest'

export interface QuestData {
  days: DayValue[]
  granularity: 'day' | 'week'
  /** Where the data comes from, for the "why this quest?" view. */
  source: string
  /** The latest day with data. */
  asOf?: string
}

export function useQuestData(memberId: string) {
  const [data, setData] = useState<QuestData | null>(null)
  const [build, setBuild] = useState<Build>(() => DEMO_MEMBERS.find((m) => m.memberId === memberId)?.sex ?? 'female')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const demo = DEMO_MEMBERS.find((m) => m.memberId === memberId)
    if (demo) setBuild(demo.sex)

    async function load(): Promise<QuestData | null> {
      // The member's own watch, when they connected one in their profile.
      try {
        const response = await fetch('/api/thryve/days', { cache: 'no-store' })
        if (response.ok) {
          const body = (await response.json()) as { days?: DayValue[] }
          const days = Array.isArray(body.days) ? body.days : []
          if (days.length >= 14) return { days, granularity: 'day', source: 'Your watch, through Thryve', asOf: days.at(-1)?.day }
        }
      } catch {
        // No connection: the demo profile or the summary file.
      }
      try {
        const response = await fetch(`/api/thryve-profile/${encodeURIComponent(memberId)}`)
        if (response.ok) {
          const body = (await response.json()) as { source?: string; days?: DayValue[] }
          const days = Array.isArray(body.days) ? body.days : []
          if (days.length >= 14) {
            return { days, granularity: 'day', source: `Live from Thryve: ${body.source ?? 'data profile'}`, asOf: days.at(-1)?.day }
          }
        }
      } catch {
        // Fall back to the summary file.
      }
      try {
        const member = await fetchMember(memberId)
        if (!cancelled && !demo) setBuild(member.sex)
        const days = member.weekStarts.map((day, i) => ({
          day,
          steps: member.weeklySteps[i] ?? undefined,
          sleepMinutes: member.weeklySleep[i] ?? undefined,
        }))
        const withData = days.filter((d) => d.steps !== undefined || d.sleepMinutes !== undefined)
        return { days, granularity: 'week', source: 'Thryve dataset, weekly means', asOf: withData.at(-1)?.day }
      } catch {
        return null
      }
    }

    load().then((result) => {
      if (cancelled) return
      setData(result)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [memberId])

  return { data, build, loading }
}
