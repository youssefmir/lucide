import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'

const root = mkdtempSync(join(tmpdir(), 'lucide-dist-'))
writeFileSync(join(root, 'index.html'), '<!doctype html><title>Lucide</title>')
// serveStatic wants a path relative to the working directory.
const app = createApp({ staticRoot: relative(process.cwd(), root) })

describe('server', () => {
  it('answers /healthz', async () => {
    const res = await app.request('/healthz')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('serves the app, and index.html for unknown paths', async () => {
    expect(await (await app.request('/')).text()).toContain('Lucide')
    expect(await (await app.request('/some/screen')).text()).toContain('Lucide')
  })

  it('stubs the API', async () => {
    expect((await app.request('/api/members')).status).toBe(200)
    expect((await app.request('/api/members/U0211')).status).toBe(200)
    const res = await app.request('/api/pathway', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ priorityActions: ['hearing'] }),
    })
    expect((await res.json()).actions[0].leverId).toBe('hearing')
    expect((await app.request('/api/nope')).status).toBe(404)
  })
})
