import type { WearableMetric, WearableSummary } from './thryve.ts'

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly',
  'https://www.googleapis.com/auth/googlehealth.sleep.readonly',
]
const GOOGLE_API = 'https://health.googleapis.com/v4/users/me/'
const DAY_MS = 86_400_000
const SOURCE = 'Google Health'

function recordedMetric(values: Map<string, number>): WearableMetric | null {
  if (values.size === 0) return null
  const days = [...values.keys()].sort()
  return {
    source: SOURCE, days: days.length, firstDay: days[0], lastDay: days[days.length - 1],
    mean: [...values.values()].reduce((sum, x) => sum + x, 0) / days.length,
  }
}

function number(value: unknown) {
  return typeof value === 'number' || (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value))
    ? Number(value) : NaN
}

type CivilDate = { year: number; month: number; day: number }
type StepPoint = { civilStartTime?: { date?: CivilDate }; steps?: { countSum?: unknown } }
type SleepPoint = { sleep?: {
  interval?: { endTime?: string; endUtcOffset?: string }
  metadata?: { mainSleep?: boolean }
  summary?: { minutesAsleep?: unknown }
} }

function stepMetric(points: StepPoint[], from: string, to: string) {
  const values = new Map<string, number>()
  for (const point of points) {
    const date = point.civilStartTime?.date
    if (!date || !point.steps) continue
    const day = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
    const count = number(point.steps.countSum ?? 0)
    if (day >= from && day < to && Number.isSafeInteger(count) && count >= 0) values.set(day, count)
  }
  return recordedMetric(values)
}

function sleepMetric(points: SleepPoint[], from: string, to: string) {
  const values = new Map<string, number>()
  for (const { sleep } of points) {
    if (!sleep?.metadata?.mainSleep || !sleep.interval?.endTime) continue
    const minutes = number(sleep.summary?.minutesAsleep)
    const end = Date.parse(sleep.interval.endTime)
    const offset = sleep.interval.endUtcOffset ?? '0s'
    if (!Number.isFinite(end) || !Number.isFinite(minutes) || minutes < 0 || minutes > 1440 || !/^-?\d{1,5}s$/.test(offset)) continue
    const day = new Date(end + Number(offset.slice(0, -1)) * 1000).toISOString().slice(0, 10)
    if (day >= from && day < to) values.set(day, Math.max(minutes, values.get(day) ?? 0))
  }
  return recordedMetric(values)
}

function civil(day: string) {
  const [year, month, date] = day.split('-').map(Number)
  return { date: { year, month, day: date }, time: {} }
}

async function json<T>(request: typeof fetch, url: string, options: RequestInit): Promise<T> {
  const response = await request(url, { ...options, signal: AbortSignal.timeout(10_000), redirect: 'error' })
  if (!response.ok) throw Error('Google Health request failed')
  return response.json() as Promise<T>
}

export interface GoogleHealthClient {
  authorize(code: string, verifier: string): Promise<{ token: string; expiresIn: number }>
  summary(token: string): Promise<WearableSummary>
  revoke(token: string): Promise<void>
}

export function googleHealthClient(clientId: string, clientSecret: string, callback: string, request = fetch): GoogleHealthClient {
  return {
    async authorize(code, verifier) {
      const result = await json<{ access_token?: string; expires_in?: number }>(request, 'https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: clientId, client_secret: clientSecret, redirect_uri: callback,
          grant_type: 'authorization_code', code, code_verifier: verifier,
        }),
      })
      if (!result.access_token || !Number.isFinite(result.expires_in) || result.expires_in! <= 0) throw Error('Google access token unavailable')
      await json(request, GOOGLE_API + 'identity', { headers: { authorization: 'Bearer ' + result.access_token } })
      return { token: result.access_token, expiresIn: result.expires_in! }
    },
    async summary(token) {
      const now = new Date()
      const to = now.toISOString().slice(0, 10)
      const from = new Date(now.getTime() - 28 * DAY_MS).toISOString().slice(0, 10)
      const authorization = 'Bearer ' + token
      const stepRequest = json<{ rollupDataPoints?: StepPoint[] }>(request, GOOGLE_API + 'dataTypes/steps/dataPoints:dailyRollUp', {
        method: 'POST', headers: { authorization, 'content-type': 'application/json' },
        body: JSON.stringify({ range: { start: civil(from), end: civil(to) }, windowSizeDays: 1 }),
      })
      const sleepRequest = async () => {
        const points: SleepPoint[] = []
        const params = new URLSearchParams({
          filter: `sleep.interval.civil_end_time >= "${from}" AND sleep.interval.civil_end_time < "${to}"`,
          pageSize: '25',
        })
        for (let page = 0; page < 6; page++) {
          const response = await json<{ dataPoints?: SleepPoint[]; nextPageToken?: string }>(
            request, GOOGLE_API + 'dataTypes/sleep/dataPoints:reconcile?' + params, { headers: { authorization } },
          )
          points.push(...response.dataPoints ?? [])
          if (!response.nextPageToken) return points
          params.set('pageToken', response.nextPageToken)
        }
        throw Error('Sleep history exceeds the request limit')
      }
      const [steps, sleep] = await Promise.all([stepRequest, sleepRequest()])
      return { steps: stepMetric(steps.rollupDataPoints ?? [], from, to), sleepMinutes: sleepMetric(sleep, from, to) }
    },
    async revoke(token) {
      const response = await request('https://oauth2.googleapis.com/revoke', {
        method: 'POST', body: new URLSearchParams({ token }), signal: AbortSignal.timeout(8000), redirect: 'error',
      })
      if (!response.ok && response.status !== 400) throw Error('Google consent could not be revoked')
    },
  }
}
