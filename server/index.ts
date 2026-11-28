import { serve } from '@hono/node-server'
import { createApp } from './app.ts'

// The port: --port first (the dev script passes 8787), then $PORT (the Docker image sets 8080 for Qovery),
// then 8787. The dev script can't rely on $PORT: preview tools set it to Vite's own port, and Vite would then
// proxy /api to itself. 8787 also stays clear of 8080, which a Windows service can hold.
const flag = process.argv.indexOf('--port')
const port = Number(flag > -1 ? process.argv[flag + 1] : Number.NaN) || Number(process.env.PORT) || 8787

serve({ fetch: createApp().fetch, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`Lucide server on http://localhost:${info.port}`)
})
