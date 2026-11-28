// GET /api/thryve-profile/:memberId: the daily steps and sleep behind the avatar's quest, read live
// from the Thryve hackathon data profile linked to a Lucide demo member.
//
// Thryve gives each team ready-made data profiles (an end-user id each) and a pair of credentials
// that reads them (Thryve hackathon guide). The credentials come from the environment:
// THRYVE_ACCOUNT_AUTH (username:password) and THRYVE_APP_AUTH (authID:authSecret).
// THRYVE_ENVIRONMENT=qa selects the hackathon API (see docs/PREVENTION-INTEGRATION.md).
// THRYVE_DEMO_PROFILES overrides the links below, as "U0211=<endUserId>,U0875=<endUserId>".
// Without credentials the route answers 503, and the screen falls back to the summary file.

import { Hono } from 'hono'
import { fetchDailyPoints, type DailyPoint } from '../thryve.ts'

export interface DemoProfile {
  endUserId: string
  /** The profile's tag in Thryve's list, shown as the data source. */
  label: string
}

/** From the Thryve hackathon guide's list of data profiles. */
export const DEFAULT_PROFILES: Record<string, DemoProfile> = {
  U0211: { endUserId: 'a463e0bf26d790d6afdfda0cfd161cf5', label: 'IT Manager profile (Withings)' },
  U0875: { endUserId: '1e2e53da12e0a9aebb3750af3c5857e1', label: 'Sedentary Techie profile (Apple)' },
}

export function demoProfiles(env: Record<string, string | undefined> = process.env): Record<string, DemoProfile> {
  const raw = env.THRYVE_DEMO_PROFILES?.trim()
  if (!raw) return DEFAULT_PROFILES
  const profiles: Record<string, DemoProfile> = {}
  for (const pair of raw.split(',')) {
    const [memberId, endUserId] = pair.split('=').map((part) => part?.trim())
    if (memberId && endUserId && /^[a-f0-9]{16,64}$/i.test(endUserId)) {
      profiles[memberId] = { endUserId, label: 'Thryve data profile' }
    }
  }
  return profiles
}

interface Deps {
  env?: Record<string, string | undefined>
  fetchDays?: typeof fetchDailyPoints
  now?: () => number
}

const CACHE_MS = 10 * 60_000

export function createThryveProfileRoutes(deps: Deps = {}) {
  const env = deps.env ?? process.env
  const fetchDays = deps.fetchDays ?? fetchDailyPoints
  const now = deps.now ?? Date.now
  const cache = new Map<string, { at: number; days: DailyPoint[] }>()

  return new Hono().get('/:memberId', async (c) => {
    c.header('Cache-Control', 'no-store')
    const account = env.THRYVE_ACCOUNT_AUTH
    const app = env.THRYVE_APP_AUTH
    if (!account?.includes(':') || !app?.includes(':')) return c.json({ error: 'Thryve is not configured.' }, 503)
    const profile = demoProfiles(env)[c.req.param('memberId')]
    if (!profile) return c.json({ error: 'No Thryve profile for this member.' }, 404)

    const hit = cache.get(profile.endUserId)
    if (hit && now() - hit.at < CACHE_MS) return c.json({ source: profile.label, days: hit.days })
    try {
      const environment = env.THRYVE_ENVIRONMENT === 'qa' ? 'qa' : 'production'
      const days = await fetchDays(account, app, profile.endUserId, { environment })
      cache.set(profile.endUserId, { at: now(), days })
      return c.json({ source: profile.label, days })
    } catch (error) {
      console.warn(`[thryve-profile] ${error instanceof Error ? error.message : 'request failed'}`)
      return c.json({ error: 'Thryve data unavailable.' }, 502)
    }
  })
}
