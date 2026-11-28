import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie'
import { createThryveClient, type ThryveClient } from '../thryve.ts'

const COOKIE = 'lucide_thryve'
const PATH = '/api/thryve'

interface Config {
  client: ThryveClient
  secret: string
  origin: string
}

export function thryveConfig(env: NodeJS.ProcessEnv): Config | undefined {
  const account = env.THRYVE_ACCOUNT_AUTH
  const app = env.THRYVE_APP_AUTH
  const secret = env.THRYVE_SESSION_SECRET
  const origin = env.THRYVE_APP_ORIGIN
  const environment = env.THRYVE_ENVIRONMENT ?? 'production'
  if (!account?.includes(':') || !app?.includes(':') || !origin || !secret || secret.length < 32) return
  if (environment !== 'production' && environment !== 'qa') return
  try {
    const url = new URL(origin)
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
    if (url.origin !== origin || (url.protocol !== 'https:' && !local)) return
    return { client: createThryveClient(account, app, fetch, environment), secret, origin }
  } catch {
    return
  }
}

export function createThryveRoutes(config = thryveConfig(process.env)) {
  const route = new Hono()
  const cookie = { httpOnly: true, secure: config?.origin.startsWith('https:') ?? true, sameSite: 'Strict' as const, path: PATH }
  route.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    if (c.req.method !== 'GET' && (!config || c.req.header('origin') !== config.origin)) {
      return c.json({ error: 'Connection unavailable' }, config ? 403 : 503)
    }
    await next()
  })

  route.get('/status', async (c) => {
    const session = config && await getSignedCookie(c, config.secret, COOKIE)
    return c.json({ available: !!config, session: !!session })
  })

  route.post('/connect', async (c) => {
    if (!config) return c.json({ error: 'Connection unavailable' }, 503)
    const consent = await c.req.json().catch(() => null)
    if (consent?.allowActivityAndSleep !== true) return c.json({ error: 'Consent required' }, 400)
    const current = await getSignedCookie(c, config.secret, COOKIE)
    const alias = typeof current === 'string' ? current : randomUUID()
    try {
      const token = await config.client.token(alias)
      await setSignedCookie(c, COOKIE, alias, config.secret, { ...cookie, maxAge: 180 * 86400 })
      return c.json({ url: await config.client.widget(token) })
    } catch {
      return c.json({ error: 'Thryve connection failed' }, 502)
    }
  })

  route.get('/summary', async (c) => {
    if (!config) return c.json({ error: 'Connection unavailable' }, 503)
    const alias = await getSignedCookie(c, config.secret, COOKIE)
    if (!alias) return c.json({ error: 'Open the connection first' }, 401)
    try {
      return c.json(await config.client.summary(await config.client.token(alias)))
    } catch {
      return c.json({ error: 'Thryve summary unavailable' }, 502)
    }
  })

  // The member's own daily history, for today's quest and the habit changes (the avatar).
  route.get('/days', async (c) => {
    if (!config) return c.json({ error: 'Connection unavailable' }, 503)
    const alias = await getSignedCookie(c, config.secret, COOKIE)
    if (!alias) return c.json({ error: 'Open the connection first' }, 401)
    try {
      return c.json({ source: 'your watch, through Thryve', days: await config.client.days(await config.client.token(alias)) })
    } catch {
      return c.json({ error: 'Thryve history unavailable' }, 502)
    }
  })

  route.delete('/connection', async (c) => {
    if (!config) return c.json({ error: 'Connection unavailable' }, 503)
    const alias = await getSignedCookie(c, config.secret, COOKIE)
    if (alias) {
      try {
        await config.client.remove(await config.client.token(alias))
      } catch {
        return c.json({ error: 'Thryve removal unavailable' }, 502)
      }
    }
    deleteCookie(c, COOKIE, cookie)
    return c.body(null, 204)
  })
  return route
}
