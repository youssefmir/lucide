import { describe, expect, it, vi } from 'vitest'
import { FALLBACK_PROFILE, fetchProfile, parseProfile } from './profile'

function respond(status: number, body: unknown) {
  return vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status }))) as unknown as typeof fetch
}

describe('the member profile', () => {
  it('reads the sex and the age band of GET /api/members/:id', async () => {
    const fetcher = respond(200, { id: 'U0875', sex: 'female', ageBand: '50-59', source: 'Fitbit' })
    expect(await fetchProfile('U0875', fetcher)).toEqual({ sex: 'female', ageBand: '50-59', age: 55 })
    expect(fetcher).toHaveBeenCalledWith('/api/members/U0875', expect.anything())
  })

  it('falls back to U0211, a man aged 50 to 59, when the call fails', async () => {
    expect(FALLBACK_PROFILE).toEqual({ sex: 'male', ageBand: '50-59', age: 55 })
    expect(await fetchProfile('U9999', respond(404, { error: 'Unknown member' }))).toEqual(FALLBACK_PROFILE)
    const offline = vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))) as unknown as typeof fetch
    expect(await fetchProfile('U0211', offline)).toEqual(FALLBACK_PROFILE)
  })

  it('rejects a profile it cannot use', () => {
    expect(parseProfile(null)).toBeNull()
    expect(parseProfile({ sex: 'other', ageBand: '50-59' })).toBeNull()
    expect(parseProfile({ sex: 'male', ageBand: 'fifties' })).toBeNull()
    expect(parseProfile({ sex: 'male' })).toBeNull()
  })
})
