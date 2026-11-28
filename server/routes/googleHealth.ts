import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie, getSignedCookie, setCookie, setSignedCookie } from 'hono/cookie'
import { GOOGLE_SCOPES, googleHealthClient, type GoogleHealthClient } from '../googleHealth.ts'

const ROUTE = '/api/google-health'
const FLOW = 'lucide_google_flow'
const TOKEN = 'lucide_google_token'

interface Config {
  origin: string
  clientId: string
  secret: string
  client: GoogleHealthClient
}

function configFrom(env: NodeJS.ProcessEnv): Config | undefined {
  const { GOOGLE_HEALTH_CLIENT_ID: clientId, GOOGLE_HEALTH_CLIENT_SECRET: clientSecret,
    GOOGLE_HEALTH_SESSION_SECRET: secret, GOOGLE_HEALTH_APP_ORIGIN: origin } = env
  if (!clientId || !clientSecret || !secret || secret.length < 32 || !origin) return
  try {
    const url = new URL(origin)
    const localhost = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
    if (url.origin !== origin || (url.protocol !== 'https:' && !localhost)) return
    return { clientId, secret, origin, client: googleHealthClient(clientId, clientSecret, origin + ROUTE + '/callback') }
  } catch {
    return
  }
}

function seal(value: string, secret: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', createHash('sha256').update(secret).digest(), iv)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url')
}

function unseal(value: string | undefined, secret: string) {
  if (!value) return
  try {
    const bytes = Buffer.from(value, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', createHash('sha256').update(secret).digest(), bytes.subarray(0, 12))
    decipher.setAuthTag(bytes.subarray(12, 28))
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8')
  } catch {
    return
  }
}

/** Where the member comes back after Google's consent screen: a fixed list of pages, nothing else. */
const RETURN_PAGES: Record<string, string> = { watch: '/tests/watch', sleep: '/prevention#sleep', profile: '/profile' }
const destination = (target?: string) => (target && Object.hasOwn(RETURN_PAGES, target) ? RETURN_PAGES[target] : RETURN_PAGES.watch)

export function createGoogleHealthRoutes(config = configFrom(process.env)) {
  const routes = new Hono()
  const cookie = { path: ROUTE, httpOnly: true, secure: config?.origin.startsWith('https:') ?? true }
  const flowCookie = { ...cookie, sameSite: 'Lax' as const }
  const tokenCookie = { ...cookie, sameSite: 'Strict' as const }

  routes.use('*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    c.header('Referrer-Policy', 'no-referrer')
    if (c.req.method !== 'GET' && c.req.header('origin') !== config?.origin) return c.json({ error: 'Unexpected origin' }, 403)
    await next()
  })

  routes.get('/status', (c) => c.json({
    available: !!config,
    connected: !!config && !!unseal(getCookie(c, TOKEN), config.secret),
  }))

  routes.post('/connect', async (c) => {
    if (!config) return c.json({ error: 'Google Health unavailable' }, 503)
    const input = await c.req.json().catch(() => null)
    if (input?.allowActivityAndSleep !== true) return c.json({ error: 'Consent required' }, 400)
    const target = typeof input.returnTo === 'string' && Object.hasOwn(RETURN_PAGES, input.returnTo) ? input.returnTo : 'watch'
    const state = randomBytes(32).toString('base64url')
    const verifier = randomBytes(32).toString('base64url')
    const redirect = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    redirect.search = new URLSearchParams({
      client_id: config.clientId, redirect_uri: config.origin + ROUTE + '/callback',
      response_type: 'code', scope: GOOGLE_SCOPES.join(' '), access_type: 'online',
      state, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
    }).toString()
    await setSignedCookie(c, FLOW, [state, verifier, target].join(':'), config.secret, { ...flowCookie, maxAge: 600 })
    return c.json({ url: redirect.href })
  })

  routes.get('/callback', async (c) => {
    if (!config) return c.json({ error: 'Google Health unavailable' }, 503)
    const flow = await getSignedCookie(c, config.secret, FLOW)
    const [state, verifier, target] = typeof flow === 'string' ? flow.split(':') : []
    if (!state || !verifier || state !== c.req.query('state')) return c.json({ error: 'Invalid connection state' }, 400)
    deleteCookie(c, FLOW, flowCookie)
    const code = c.req.query('code')
    const redirect = new URL(destination(target), config.origin)
    try {
      if (!code) throw Error('Missing code')
      const { token, expiresIn } = await config.client.authorize(code, verifier)
      setCookie(c, TOKEN, seal(token, config.secret), { ...tokenCookie, maxAge: Math.min(3600, Math.floor(expiresIn)) })
      redirect.searchParams.set('googleHealth', 'connected')
    } catch {
      redirect.searchParams.set('googleHealth', 'unavailable')
    }
    return c.redirect(redirect.href)
  })

  routes.get('/summary', async (c) => {
    if (!config) return c.json({ error: 'Google Health unavailable' }, 503)
    const token = unseal(getCookie(c, TOKEN), config.secret)
    if (!token) return c.json({ error: 'Google connection expired' }, 401)
    try {
      return c.json(await config.client.summary(token))
    } catch {
      return c.json({ error: 'Google summary unavailable' }, 502)
    }
  })

  routes.delete('/connection', async (c) => {
    if (!config) return c.json({ error: 'Google Health unavailable' }, 503)
    const token = unseal(getCookie(c, TOKEN), config.secret)
    try {
      if (token) await config.client.revoke(token)
      deleteCookie(c, TOKEN, tokenCookie)
      return c.body(null, 204)
    } catch {
      return c.json({ error: 'Connection could not be revoked' }, 502)
    }
  })
  return routes
}
