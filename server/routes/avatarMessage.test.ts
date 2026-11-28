import { describe, expect, it, vi } from 'vitest'
import { buildAvatarPrompt, checkMessage, createAvatarMessageRoutes, parseAvatarMessageRequest, templateMessage, type AvatarMessageRequest } from './avatarMessage'

const zones = { memory: 'todo', hearing: 'act', vision: 'done', heart: 'todo', breathing: 'todo', bloodSugar: 'todo', sleep: 'todo', falls: 'todo' } as const
const request: AvatarMessageRequest = { zones: { ...zones }, quest: { kind: 'keep', title: 'Try 7,400 steps today' }, streakMonths: 1 }
const config = { baseUrl: 'https://gateway.example', apiKey: 'test', model: 'claude-sonnet' }

function post(app: ReturnType<typeof createAvatarMessageRoutes>, body: unknown) {
  return app.request('/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
}

describe('avatar message', () => {
  it('accepts only the coded facts', () => {
    expect(parseAvatarMessageRequest(request)).toEqual(request)
    expect(parseAvatarMessageRequest({ ...request, zones: { ...zones, heart: 'bad' } })).toBeNull()
    expect(parseAvatarMessageRequest({ ...request, quest: { kind: 'party', title: 'x' } })).toBeNull()
  })

  it('sends no name, only the checks, the quest and the streak', () => {
    const prompt = buildAvatarPrompt(request)
    expect(prompt).toContain('Checks with a step to take: hearing.')
    expect(prompt).toContain('Try 7,400 steps today')
  })

  it('writes a template that never pushes after a short night', () => {
    expect(templateMessage({ ...request, quest: { kind: 'rest', title: 'Take it easy' } })).toContain('rest counts')
    expect(templateMessage(request)).toContain('hearing')
  })

  it("refuses Claude's line when it breaks a rule", () => {
    expect(checkMessage('Book your hearing follow-up today.', request)).toBe('Book your hearing follow-up today.')
    expect(checkMessage('Walk 9,999 steps today.', request)).toBeNull()
    expect(checkMessage('This test detects hearing loss.', request)).toBeNull()
    expect(checkMessage('Great job!', request)).toBeNull()
  })

  it('answers with the template without a key, and with Claude when it keeps the rules', async () => {
    expect(await (await post(createAvatarMessageRoutes({ config: null }), request)).json()).toMatchObject({ source: 'template' })
    const call = vi.fn().mockResolvedValue('Your hearing check left one step. Open it when you have five minutes.')
    expect(await (await post(createAvatarMessageRoutes({ config, call }), request)).json()).toEqual({
      message: 'Your hearing check left one step. Open it when you have five minutes.',
      source: 'claude',
    })
    const failing = createAvatarMessageRoutes({ config, call: vi.fn().mockRejectedValue(new Error('HTTP 500')), log: { warn: () => {} } })
    expect(await (await post(failing, request)).json()).toMatchObject({ source: 'template' })
    expect((await post(createAvatarMessageRoutes({ config: null }), { zones })).status).toBe(400)
  })
})
