import { describe, expect, it, vi } from 'vitest'
import { summarizeWearable, type ThryveClient } from '../thryve'
import { createThryveRoutes } from './thryve'

const origin = 'https://lucide.example'
const token = 'thryve-test-user-000001'
const empty = { steps: null, sleepMinutes: null }

function fixture() {
  const client: ThryveClient = {
    token: vi.fn(async () => token),
    widget: vi.fn(async () => 'https://connect.thryve.de/?test=widget'),
    summary: vi.fn(async () => empty),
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
    expect(summary.headers.get('cache-control')).toBe('no-store')

    const disconnected = await route.request('/connection', {
      method: 'DELETE', headers: { origin, cookie: cookie.split(';')[0] },
    })
    expect(disconnected.status).toBe(204)
    expect(client.remove).toHaveBeenCalledWith(token)
    expect(disconnected.headers.get('set-cookie')).toContain('Max-Age=0')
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
