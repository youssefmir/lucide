import { Hono } from 'hono'
import { expect, it, vi } from 'vitest'
import { createGoogleHealthRoutes } from './googleHealth.ts'

const origin = 'https://lucide.example'
const config = () => {
  const client = {
    authorize: vi.fn(async () => ({ token: 'mock-provider-access-token', expiresIn: 3600 })),
    summary: vi.fn(async () => ({ steps: null, sleepMinutes: null })),
    revoke: vi.fn(async () => {}),
  }
  const app = new Hono().route('/api/google-health', createGoogleHealthRoutes({
    origin, clientId: 'testing-client', secret: 'testing-secret-with-at-least-32-characters', client,
  }))
  return { client, app }
}

it('requires same-origin consent to start Google Health', async () => {
  const { app } = config()
  const path = '/api/google-health/connect'
  expect((await app.request(path, { method: 'POST', headers: { origin: 'https://other.example' } })).status).toBe(403)
  expect((await app.request(path, { method: 'POST', headers: { origin }, body: '{}' })).status).toBe(400)
})

it('binds an OAuth return to its browser, then keeps the token encrypted and revokes on disconnect', async () => {
  const { app, client } = config()
  const connect = await app.request('/api/google-health/connect', {
    method: 'POST', headers: { origin }, body: JSON.stringify({ allowActivityAndSleep: true, returnTo: 'sleep' }),
  })
  const authorize = new URL((await connect.json()).url)
  expect(authorize.origin).toBe('https://accounts.google.com')
  expect(authorize.searchParams.get('code_challenge_method')).toBe('S256')
  const flow = connect.headers.get('set-cookie')!.split(';')[0]
  const callback = '/api/google-health/callback?code=test-code&state='
  expect((await app.request(callback + 'wrong', { headers: { cookie: flow } })).status).toBe(400)
  const result = await app.request(callback + authorize.searchParams.get('state'), { headers: { cookie: flow } })
  expect(result.headers.get('location')).toBe(origin + '/prevention?googleHealth=connected#sleep')
  const encrypted = result.headers.getSetCookie().find((cookie) => cookie.startsWith('lucide_google_token='))!
  expect(encrypted).toContain('HttpOnly')
  expect(encrypted).not.toContain('mock-provider-access-token')
  const cookie = encrypted.split(';')[0]
  expect((await app.request('/api/google-health/summary', { headers: { cookie } })).status).toBe(200)
  expect((await app.request('/api/google-health/connection', { method: 'DELETE', headers: { origin, cookie } })).status).toBe(204)
  expect(client.revoke).toHaveBeenCalledWith('mock-provider-access-token')
})
