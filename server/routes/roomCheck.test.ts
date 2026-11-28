import { describe, expect, it, vi } from 'vitest'
import {
  buildRoomPrompt,
  createRoomCheckRoutes,
  MAX_IMAGE_BASE64,
  parseRoomCheck,
  parseRoomCheckRequest,
  roomCheckTool,
  type RoomCheckRequest,
} from './roomCheck'

const config = { baseUrl: 'https://gateway.example', apiKey: 'test', model: 'claude-sonnet' }
const quiet = { info: () => {}, warn: () => {} }
const body: RoomCheckRequest = { image: 'aGVsbG8=', mediaType: 'image/jpeg', room: 'Hallway', detected: ['rug', 'cable'] }

function post(app: ReturnType<typeof createRoomCheckRoutes>, payload: unknown) {
  return app.request('/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
}

describe('parseRoomCheckRequest', () => {
  it('accepts a small photo, a room and known labels only', () => {
    expect(parseRoomCheckRequest({ ...body, detected: ['rug', 'rug', 'nope'] })).toEqual({ ...body, detected: ['rug'] })
  })

  it('refuses a missing, oversized or non-base64 photo, and unknown rooms or types', () => {
    expect(parseRoomCheckRequest({ ...body, image: '' })).toBeNull()
    expect(parseRoomCheckRequest({ ...body, image: 'A'.repeat(MAX_IMAGE_BASE64 + 4) })).toBeNull()
    expect(parseRoomCheckRequest({ ...body, image: 'not base64!' })).toBeNull()
    expect(parseRoomCheckRequest({ ...body, mediaType: 'image/gif' })).toBeNull()
    expect(parseRoomCheckRequest({ ...body, room: 'Kitchen' })).toBeNull()
  })
})

describe('the prompt', () => {
  it('sends the image and the marked labels, and lists only checklist types', () => {
    const prompt = buildRoomPrompt(body)
    expect(prompt.content[0]).toMatchObject({ type: 'image', source: { media_type: 'image/jpeg', data: 'aGVsbG8=' } })
    expect(prompt.content[1]).toMatchObject({ type: 'text' })
    expect((prompt.content[1] as { text: string }).text).toContain('rug (Rug or mat), cable (Cable on the floor)')
    expect(roomCheckTool.input_schema.properties.hazards.items.properties.type.enum).toContain('bathGrip')
  })
})

describe('parseRoomCheck', () => {
  it('keeps known types once, cleans dashes and drops unusable items', () => {
    const result = parseRoomCheck({
      summary: 'Move the cable first — it crosses the path.',
      hazards: [
        { type: 'cable', seen: true, change: 'Run the cable along the wall.' },
        { type: 'cable', seen: true, change: 'Duplicate.' },
        { type: 'dragon', seen: true, change: 'Slay it.' },
        { type: 'rug', seen: false, change: 'ignored' },
        { type: 'lighting', seen: true, change: '' },
      ],
    })
    expect(result).toEqual({
      summary: 'Move the cable first, it crosses the path.',
      suggestions: [
        { type: 'cable', seen: true, change: 'Run the cable along the wall.' },
        { type: 'rug', seen: false, change: '' },
      ],
    })
  })

  it('refuses a reply without a summary', () => {
    expect(parseRoomCheck({ hazards: [] })).toBeNull()
    expect(parseRoomCheck(null)).toBeNull()
  })
})

describe('/api/room-check', () => {
  it('says whether Claude is available', async () => {
    expect(await (await createRoomCheckRoutes({ config: null }).request('/')).json()).toEqual({ available: false })
    expect(await (await createRoomCheckRoutes({ config }).request('/')).json()).toEqual({ available: true })
  })

  it('answers 503 without a key, and 400 on a bad body', async () => {
    expect((await post(createRoomCheckRoutes({ config: null }), body)).status).toBe(503)
    expect((await post(createRoomCheckRoutes({ config, log: quiet }), { room: 'Hallway' })).status).toBe(400)
  })

  it("returns Claude's checked result", async () => {
    const call = vi.fn().mockResolvedValue({ summary: 'Move the rug first.', hazards: [{ type: 'rug', seen: true, change: 'Take the rug away.' }] })
    const res = await post(createRoomCheckRoutes({ config, call, log: quiet }), body)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ summary: 'Move the rug first.', suggestions: [{ type: 'rug', seen: true, change: 'Take the rug away.' }] })
    expect(call).toHaveBeenCalledWith(body, config)
  })

  it('answers 502 when Claude fails, and 429 over the limit', async () => {
    const failing = createRoomCheckRoutes({ config, log: quiet, call: vi.fn().mockRejectedValue(new Error('HTTP 500')) })
    expect((await post(failing, body)).status).toBe(502)
    const call = vi.fn().mockResolvedValue({ summary: 'Looks clear.', hazards: [] })
    const limited = createRoomCheckRoutes({ config, log: quiet, call, maxCallsPer10Minutes: 1 })
    expect((await post(limited, body)).status).toBe(200)
    expect((await post(limited, body)).status).toBe(429)
  })
})
