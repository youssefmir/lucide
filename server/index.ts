import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { serve } from '@hono/node-server'
import { createApp } from './app.ts'

// Local runs: the project's .env wins for the AI gateway. Claude Code's own shell sets ANTHROPIC_BASE_URL
// to api.anthropic.com, and Node's --env-file never overrides a variable that is already set, so the
// gateway key would go to the wrong host. The Docker image has no .env (see .dockerignore): there,
// Qovery's variables are used as they are.
if (existsSync('.env')) {
  const local = parseEnv(readFileSync('.env', 'utf8'))
  for (const key of ['ANTHROPIC_BASE_URL', 'ANTHROPIC_API_KEY', 'CLAUDE_MODEL', 'HACKATHON_AI_BASE_URL', 'HACKATHON_AI_KEY']) {
    if (local[key]) process.env[key] = local[key]
  }
}

// The port: --port first (the dev script passes 8787), then $PORT (the Docker image sets 8080 for Qovery),
// then 8787. The dev script can't rely on $PORT: preview tools set it to Vite's own port, and Vite would then
// proxy /api to itself. 8787 also stays clear of 8080, which a Windows service can hold.
const flag = process.argv.indexOf('--port')
const port = Number(flag > -1 ? process.argv[flag + 1] : Number.NaN) || Number(process.env.PORT) || 8787

serve({ fetch: createApp().fetch, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`Lucide server on http://localhost:${info.port}`)
})
