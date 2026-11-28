import { serve } from '@hono/node-server'
import { createApp } from './app.ts'

const port = Number(process.env.PORT) || 8080

serve({ fetch: createApp().fetch, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`Lucide server on http://localhost:${info.port}`)
})
