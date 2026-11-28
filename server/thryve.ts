const ENDPOINTS = {
  production: { api: 'https://api.thryve.de', widget: 'https://connect.thryve.de' },
  qa: { api: 'https://api-qa.thryve.de', widget: 'https://connect.qa.thryve.de' },
} as const

type ThryveEnvironment = keyof typeof ENDPOINTS

interface DateRange {
  from: string
  to: string
}

export interface WearableMetric {
  mean: number
  days: number
  source: string
  firstDay: string
  lastDay: string
}

export interface WearableSummary {
  steps: WearableMetric | null
  sleepMinutes: WearableMetric | null
}

const SOURCES: Record<number, string> = { 1: 'Fitbit', 2: 'Garmin', 5: 'Apple Health' }
const DAY = /^\d{4}-\d{2}-\d{2}$/
const TYPES = { steps: 1000, sleepMinutes: 2000 } as const
type DailyValue = { day?: string; value?: string | number; dailyDynamicValueType?: string | number }
type DailySource = { dataSource: number; data?: DailyValue[] }

/** Pick one source per metric, with the best coverage. Never sum across devices. */
export function summarizeWearable(payload: unknown, from: string, to: string): WearableSummary {
  if (!Array.isArray(payload)) throw new Error('Unexpected Thryve response')
  const sources: DailySource[] = payload.flatMap((user) => Array.isArray(user?.dataSources) ? user.dataSources : [])

  function summarize(type: number): WearableMetric | null {
    let best: WearableMetric | null = null
    for (const source of sources) {
      if (!Array.isArray(source?.data)) continue
      const days = new Map<string, number>()
      for (const point of source.data) {
        const day = point?.day
        if (!day || !DAY.test(day) || day < from || day > to || Number(point.dailyDynamicValueType) !== type) continue
        if (point.value === '' || point.value === undefined || point.value === null) continue
        const value = Number(point.value)
        if (!Number.isFinite(value) || value < 0 || (type === TYPES.sleepMinutes && value > 1440)) continue
        days.set(day, value)
      }
      if (!days.size || (best && best.days >= days.size)) continue
      const ordered = [...days.keys()].sort()
      best = {
        mean: [...days.values()].reduce((a, b) => a + b, 0) / days.size,
        days: days.size,
        source: SOURCES[source.dataSource] ?? 'Connected provider',
        firstDay: ordered[0],
        lastDay: ordered[ordered.length - 1],
      }
    }
    return best
  }

  return { steps: summarize(TYPES.steps), sleepMinutes: summarize(TYPES.sleepMinutes) }
}

export interface ThryveClient {
  token(alias: string): Promise<string>
  widget(token: string): Promise<string>
  summary(token: string, range?: DateRange): Promise<WearableSummary>
  remove(token: string): Promise<void>
}

export class ThryveRequestError extends Error {
  constructor(status: number) {
    super(`Thryve request failed (HTTP ${status})`)
  }
}

function recentDays(): DateRange {
  const now = Date.now()
  const day = (offset: number) => new Date(now - offset * 86_400_000).toISOString().slice(0, 10)
  return { from: day(28), to: day(1) }
}

/** The credentials and end-user tokens stay on the server. */
export function createThryveClient(
  account: string,
  app: string,
  request = fetch,
  environment: ThryveEnvironment = 'production',
): ThryveClient {
  const endpoints = ENDPOINTS[environment]
  async function call(path: string, data: URLSearchParams | string, method = 'POST') {
    const response = await request(endpoints.api + path, {
      method,
      headers: {
        authorization: 'Basic ' + Buffer.from(account).toString('base64'),
        appauthorization: 'Basic ' + Buffer.from(app).toString('base64'),
        ...(typeof data === 'string' ? { 'content-type': 'application/json' } : {}),
      },
      body: data,
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new ThryveRequestError(response.status)
    return response
  }

  return {
    async token(alias) {
      const response = await call('/v5/accessToken', new URLSearchParams({ partnerUserID: alias }))
      const token = (await response.text()).trim()
      if (!/^[a-zA-Z0-9-]{20,128}$/.test(token)) throw new Error('Invalid Thryve user')
      return token
    },
    async widget(token) {
      const response = await call('/widget/v6/connection', JSON.stringify({ endUserId: token, locale: 'en' }))
      const data = await response.json()
      const url = new URL(data?.data?.url)
      if (url.origin !== endpoints.widget) throw new Error('Unexpected Thryve widget')
      return url.href
    },
    async summary(token, { from, to } = recentDays()) {
      const response = await call('/v5/dailyDynamicValues', new URLSearchParams({
        authenticationToken: token, startDay: from, endDay: to, valueTypes: '1000,2000',
      }))
      return summarizeWearable(await response.json(), from, to)
    },
    async remove(token) {
      await call('/v5/userInformation', new URLSearchParams({
        authenticationToken: token, deletionDate: new Date().toISOString(),
      }), 'DELETE')
    },
  }
}
