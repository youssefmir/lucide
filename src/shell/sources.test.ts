import { describe, expect, it } from 'vitest'
import { SOURCE_GROUPS } from './sources'

describe('sources', () => {
  const all = SOURCE_GROUPS.flatMap((g) => g.sources)

  it('links every source over https, once', () => {
    expect(all.every((s) => s.url.startsWith('https://'))).toBe(true)
    expect(new Set(all.map((s) => s.url)).size).toBe(all.length)
  })

  it('has no dashes used as punctuation in the copy (docs/COPY.md)', () => {
    for (const s of all) expect(`${s.usedFor} ${s.citation}`).not.toMatch(/ [—–] /)
  })
})
