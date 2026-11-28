// The Lucide server: the built app, /healthz for Qovery, and the API.
// Each API route lives in its own file in server/routes/, so issues 03 and 10
// can work on them in parallel.

import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import { members } from './routes/members.ts'
import { pathway } from './routes/pathway.ts'
import { createGoogleHealthRoutes } from './routes/googleHealth.ts'
import { createRoomCheckRoutes } from './routes/roomCheck.ts'
import { createAvatarMessageRoutes } from './routes/avatarMessage.ts'
import { createThryveRoutes } from './routes/thryve.ts'
import { createThryveProfileRoutes } from './routes/thryveProfiles.ts'

export function createApp({ staticRoot = './dist' }: { staticRoot?: string | null } = {}) {
  const app = new Hono()

  app.get('/healthz', (c) => c.json({ ok: true }))

  app.route('/api/members', members)
  app.route('/api/pathway', pathway)
  app.route('/api/thryve', createThryveRoutes())
  app.route('/api/thryve-profile', createThryveProfileRoutes())
  app.route('/api/google-health', createGoogleHealthRoutes())
  app.route('/api/room-check', createRoomCheckRoutes())
  app.route('/api/avatar-message', createAvatarMessageRoutes())
  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

  if (staticRoot !== null) {
    // The built app, then index.html for any other path (single-page app).
    app.use('/*', serveStatic({ root: staticRoot }))
    app.get('*', serveStatic({ root: staticRoot, path: 'index.html' }))
  }

  return app
}
