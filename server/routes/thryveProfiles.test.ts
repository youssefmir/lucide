import { describe, expect, it, vi } from 'vitest'
import { dailyPoints, thryveApiUrl } from '../thryve'
import { createThryveProfileRoutes, DEFAULT_PROFILES, demoProfiles } from './thryveProfiles'

const env = { THRYVE_ACCOUNT_AUTH: 'user:pass', THRYVE_APP_AUTH: 'id:secret' }

describe('thryve QA environment', () => {
  it('uses the hackathon QA API unless told otherwise', () => {
    expect(thryveApiUrl({})).toBe('https://api-qa.thryve.de')
    expect(thryveApiUrl({ THRYVE_API_URL: 'https://api.thryve.de/' })).toBe('https://api.thryve.de')
  })
})

describe('dailyPoints', () => {
  it('keeps one source per metric, the one with the most days, and casts the string values', () => {
    const payload = [{
      dataSources: [
        { dataSource: 8, data: [
          { day: '2026-11-01', dailyDynamicValueType: 1000, value: '7000' },
          { day: '2026-11-02', dailyDynamicValueType: 1000, value: '8000' },
          { day: '2026-11-02', dailyDynamicValueType: 2000, value: '420' },
        ] },
        { dataSource: 18, data: [
          { day: '2026-11-01', dailyDynamicValueType: 1000, value: '99999' },
          { day: '2026-11-01', dailyDynamicValueType: 2000, value: '5000' },
          { day: '2026-10-01', dailyDynamicValueType: 1000, value: '1' },
        ] },
      ],
    }]
    expect(dailyPoints(payload, '2026-10-15', '2026-11-30')).toEqual([
      { day: '2026-11-01', steps: 7000 },
      { day: '2026-11-02', steps: 8000, sleepMinutes: 420 },
    ])
  })
})

describe('/api/thryve-profile', () => {
  it('links the two demo members to Thryve data profiles, and can be overridden', () => {
    expect(Object.keys(DEFAULT_PROFILES)).toEqual(['U0211', 'U0875'])
    expect(demoProfiles({ THRYVE_DEMO_PROFILES: 'U0211=79187771a36482f013203b32712e873d, bad=zz' })).toEqual({
      U0211: { endUserId: '79187771a36482f013203b32712e873d', label: 'Thryve data profile' },
    })
  })

  it('answers 503 without credentials and 404 for a member without a profile', async () => {
    expect((await createThryveProfileRoutes({ env: {} }).request('/U0211')).status).toBe(503)
    expect((await createThryveProfileRoutes({ env }).request('/U0001')).status).toBe(404)
  })

  it('returns the profile days, cached for ten minutes', async () => {
    const fetchDays = vi.fn().mockResolvedValue([{ day: '2026-11-27', steps: 6000, sleepMinutes: 400 }])
    let t = 0
    const app = createThryveProfileRoutes({ env, fetchDays, now: () => t })
    const body = await (await app.request('/U0211')).json()
    expect(body).toEqual({ source: 'IT Manager profile (Withings)', days: [{ day: '2026-11-27', steps: 6000, sleepMinutes: 400 }] })
    expect(fetchDays).toHaveBeenCalledWith('user:pass', 'id:secret', 'a463e0bf26d790d6afdfda0cfd161cf5')
    t = 60_000
    await app.request('/U0211')
    expect(fetchDays).toHaveBeenCalledTimes(1)
  })

  it('answers 502 when Thryve fails', async () => {
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = createThryveProfileRoutes({ env, fetchDays: vi.fn().mockRejectedValue(new Error('HTTP 401')) })
    expect((await app.request('/U0875')).status).toBe(502)
    quiet.mockRestore()
  })
})
