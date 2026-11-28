import { describe, expect, it, vi } from 'vitest'
import { createThryveClient, summarizeWearable, type ThryveClient } from '../thryve'
import { createThryveRoutes, thryveConfig } from './thryve'

const origin = 'https://lucide.example'
const token = 'thryve-test-user-000001'
const empty = { steps: null, sleepMinutes: null }

function fixture() {
  const client: ThryveClient = {
    token: vi.fn(async () => token),
    widget: vi.fn(async () => 'https://connect.thryve.de/?test=widget'),
    summary: vi.fn(async () => empty),
    days: vi.fn(async () => [{ day: '2026-11-01', steps: 8000, sleepMinutes: 420 }]),
    remove: vi.fn(async () => {}),
  }
  const route = createThryveRoutes({ client, origin, secret: 'test-only-signing-key-at-least-32-characters' })
  return { route, client }
}

describe('Thryve connection', () => {
  it('requires same-origin consent and signs the browser-specific cookie', async () => {
    const { route, client } = fixture()
    const start = (requestOrigin: string, consent: boolean) => route.request('/connect', {
      method: 'POST',
      headers: { origin: requestOrigin, 'content-type': 'application/json' },
      body: JSON.stringify({ allowActivityAndSleep: consent }),
    })
    expect((await start('https://other.example', true)).status).toBe(403)
    expect((await start(origin, false)).status).toBe(400)
    expect(client.token).not.toHaveBeenCalled()
    expect((await route.request('/summary')).status).toBe(401)

    const connected = await start(origin, true)
    const cookie = connected.headers.get('set-cookie')!
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Secure')
    expect(cookie).not.toContain(token)
    expect(await connected.json()).toEqual({ url: 'https://connect.thryve.de/?test=widget' })
    const summary = await route.request('/summary', { headers: { cookie: cookie.split(';')[0] } })
    expect(await summary.json()).toEqual(empty)
    expect((await route.request('/days')).status).toBe(401)
    const days = await route.request('/days', { headers: { cookie: cookie.split(';')[0] } })
    expect(await days.json()).toEqual({ source: 'your watch, through Thryve', days: [{ day: '2026-11-01', steps: 8000, sleepMinutes: 420 }] })
    expect(summary.headers.get('cache-control')).toBe('no-store')

    const disconnected = await route.request('/connection', {
      method: 'DELETE', headers: { origin, cookie: cookie.split(';')[0] },
    })
    expect(disconnected.status).toBe(204)
    expect(client.remove).toHaveBeenCalledWith(token)
    expect(disconnected.headers.get('set-cookie')).toContain('Max-Age=0')
  })
})

describe('Thryve QA', () => {
  it('uses the QA API and widget origins and sends both credentials on an explicit historical range', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: { url: 'https://connect.qa.thryve.de/?session=preview' } }))
      .mockResolvedValueOnce(Response.json([{ dataSources: [{ dataSource: 2, data: [
        { day: '2025-11-03', dailyDynamicValueType: 1000, value: '2200' },
      ] }] }]))
    vi.stubGlobal('fetch', request)
    try {
      const env = {
        THRYVE_ACCOUNT_AUTH: 'partner:password', THRYVE_APP_AUTH: 'app:secret',
        THRYVE_SESSION_SECRET: 'test-only-signing-key-at-least-32-characters',
        THRYVE_APP_ORIGIN: origin, THRYVE_ENVIRONMENT: 'qa',
      }
      expect(thryveConfig({ ...env, THRYVE_ENVIRONMENT: 'invalid' })).toBeUndefined()
      const config = thryveConfig(env)!
      expect(await config.client.widget(token)).toBe('https://connect.qa.thryve.de/?session=preview')
      const { steps, sleepMinutes } = await config.client.summary(token, { from: '2025-11-01', to: '2025-11-07' })
      expect(steps?.days).toBe(1)
      expect(sleepMinutes).toBeNull()
      expect(request.mock.calls.map(([url]) => url)).toEqual([
        'https://api-qa.thryve.de/widget/v6/connection', 'https://api-qa.thryve.de/v5/dailyDynamicValues',
      ])
      const daily = request.mock.calls[1][1]!
      expect(new Headers(daily.headers).get('Authorization')).toBe(`Basic ${Buffer.from('partner:password').toString('base64')}`)
      expect(new Headers(daily.headers).get('AppAuthorization')).toBe(`Basic ${Buffer.from('app:secret').toString('base64')}`)
      expect(Object.fromEntries(daily.body as URLSearchParams)).toEqual({
        authenticationToken: token, startDay: '2025-11-01', endDay: '2025-11-07', valueTypes: '1000,2000',
      })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('keeps the production origin as the default and rejects an unexpected widget origin', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: { url: 'https://connect.qa.thryve.de/?session=preview' } }))
    const client = createThryveClient('partner:password', 'app:secret', request)
    await expect(client.widget(token)).rejects.toThrow('Unexpected Thryve widget')
    expect(request.mock.calls[0][0]).toBe('https://api.thryve.de/widget/v6/connection')
  })
})

describe('wearable summaries', () => {
  it('uses one source per metric, keeps real zeroes and ignores missing days', () => {
    const day = (date: number, type: number, value: string) => ({
      day: '2026-11-0' + date, dailyDynamicValueType: String(type), value,
    })
    const summary = summarizeWearable([{ dataSources: [
      { dataSource: 1, data: [day(1, 1000, '0'), day(2, 1000, '3000'), day(3, 1000, ''), day(4, 1000, '33333')] },
      { dataSource: 2, data: [day(1, 1000, '9000'), day(2, 2000, '420'), day(3, 2000, '300'), day(4, 2000, '450')] },
    ] }], '2026-11-01', '2026-11-03')
    expect(summary.steps).toEqual({ mean: 1500, days: 2, source: 'Fitbit', firstDay: '2026-11-01', lastDay: '2026-11-02' })
    expect(summary.sleepMinutes).toEqual({ mean: 360, days: 2, source: 'Garmin', firstDay: '2026-11-02', lastDay: '2026-11-03' })
  })
})
