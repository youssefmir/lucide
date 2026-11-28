// POST /api/room-check: Claude looks at a photo of a walking path at home, with the labels the
// in-browser photo checker found, and says which hazards it sees and what to change.
// GET /api/room-check: whether Claude is available, so the screen can hide the button.
//
// The photo only leaves the browser when the member taps "Ask Claude". It is resized in the
// browser first, sent once, and never stored or logged here. Claude runs behind the Qovery AI
// gateway, configured like the care plan (server/routes/pathway.ts): ANTHROPIC_BASE_URL,
// ANTHROPIC_API_KEY and CLAUDE_MODEL.
//
// The code decides what counts: Claude may only name hazard types from the checklist, and its
// text is checked (length, no dashes) before it reaches the screen.

import { Hono } from 'hono'
import { HAZARD_GUIDANCE } from '../../src/screens/fall-prevention/hazards.ts'
import { readClaudeConfig, type ClaudeConfig } from './pathway.ts'

export type HazardType = keyof typeof HAZARD_GUIDANCE
export const HAZARD_TYPES = Object.keys(HAZARD_GUIDANCE) as HazardType[]
const ROOMS = ['Hallway', 'Bathroom'] as const
const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** About 1.1 MB of image: the browser sends a JPEG of 1,024 px at most. */
export const MAX_IMAGE_BASE64 = 1_500_000
const TIMEOUT_MS = 45_000
const MAX_SUGGESTIONS = 4
const MAX_CHANGE_LENGTH = 140
const MAX_SUMMARY_LENGTH = 160

export interface RoomCheckRequest {
  /** The photo, base64 without the data: prefix. */
  image: string
  mediaType: (typeof MEDIA_TYPES)[number]
  room: (typeof ROOMS)[number]
  /** The hazard types the photo checker marked. */
  detected: HazardType[]
}

export interface RoomCheckSuggestion {
  type: HazardType
  /** True when Claude sees it in the walking path. False: a marked label Claude does not see. */
  seen: boolean
  /** What to change, one short sentence. Empty when seen is false. */
  change: string
}

export interface RoomCheckResult {
  summary: string
  suggestions: RoomCheckSuggestion[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isHazardType = (value: unknown): value is HazardType =>
  typeof value === 'string' && (HAZARD_TYPES as string[]).includes(value)

export function parseRoomCheckRequest(body: unknown): RoomCheckRequest | null {
  if (!isRecord(body)) return null
  const { image, mediaType, room, detected } = body
  if (typeof image !== 'string' || image.length === 0 || image.length > MAX_IMAGE_BASE64) return null
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image)) return null
  if (!MEDIA_TYPES.includes(mediaType as RoomCheckRequest['mediaType'])) return null
  if (!ROOMS.includes(room as RoomCheckRequest['room'])) return null
  const types = Array.isArray(detected) ? [...new Set(detected.filter(isHazardType))] : []
  return { image, mediaType: mediaType as RoomCheckRequest['mediaType'], room: room as RoomCheckRequest['room'], detected: types }
}

export const ROOM_SYSTEM_PROMPT = `You help a member of Alan, a French health insurer, make a walking path at home safer from falls. You see one photo of the path, taken by the member or a helper, and the labels an automatic photo checker drew on it.

Rules:
- Only report what you can clearly see in the walking path. If you are unsure, leave it out.
- Name hazards only with the type ids from the list given. Never invent a type.
- For each label the photo checker marked, say whether you see it in the path (seen: true or false).
- For each hazard you see, write one change: under 15 words, starting with a verb, practical, in plain English. Talk to the member as "you".
- At most ${MAX_SUGGESTIONS} hazards, the ones most likely to trip someone first.
- The summary is one sentence under 20 words: what to change first, or that the path looks clear.
- If the photo does not show a room or a path, say so in the summary and return no hazards.
- No dashes, no medical advice, no diagnosis, no figures, no emoji, no markdown.

Answer by calling the write_room_check tool.`

export function buildRoomPrompt(request: RoomCheckRequest) {
  const types = HAZARD_TYPES.map((type) => `- ${type}: ${HAZARD_GUIDANCE[type].label}`).join('\n')
  const marked = request.detected.length
    ? request.detected.map((type) => `${type} (${HAZARD_GUIDANCE[type].label})`).join(', ')
    : 'nothing'
  const text = `Room: ${request.room === 'Hallway' ? 'a hallway or other passage' : 'a bathroom'}.
The photo checker marked: ${marked}.

Hazard types you may use:
${types}`
  return {
    system: ROOM_SYSTEM_PROMPT,
    content: [
      { type: 'image', source: { type: 'base64', media_type: request.mediaType, data: request.image } },
      { type: 'text', text },
    ],
  }
}

export const roomCheckTool = {
  name: 'write_room_check',
  description: 'Give the member what you see in the walking path and what to change.',
  input_schema: {
    type: 'object',
    properties: {
      summary: { type: 'string', description: 'One sentence under 20 words.' },
      hazards: {
        type: 'array',
        description: `At most ${MAX_SUGGESTIONS}: the marked labels, and any other hazard you clearly see.`,
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: HAZARD_TYPES },
            seen: { type: 'boolean', description: 'True if you can see it in the walking path.' },
            change: { type: 'string', description: 'Under 15 words, starting with a verb. Empty if not seen.' },
          },
          required: ['type', 'seen', 'change'],
          additionalProperties: false,
        },
      },
    },
    required: ['summary', 'hazards'],
    additionalProperties: false,
  },
}

/** Clean one line of Claude's text: no dashes, one line, a length cap. Null when unusable. */
function cleanLine(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const text = value
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text || text.length > max) return null
  return text
}

/** Keeps only what the code allows: known types, once each, short clean text. */
export function parseRoomCheck(input: unknown): RoomCheckResult | null {
  if (!isRecord(input)) return null
  const summary = cleanLine(input.summary, MAX_SUMMARY_LENGTH)
  if (!summary) return null
  const seenTypes = new Set<HazardType>()
  const suggestions: RoomCheckSuggestion[] = []
  for (const item of Array.isArray(input.hazards) ? input.hazards : []) {
    if (!isRecord(item) || !isHazardType(item.type) || seenTypes.has(item.type)) continue
    const seen = item.seen === true
    const change = seen ? cleanLine(item.change, MAX_CHANGE_LENGTH) : ''
    if (seen && !change) continue
    seenTypes.add(item.type)
    suggestions.push({ type: item.type, seen, change: change ?? '' })
    if (suggestions.length >= MAX_SUGGESTIONS + 4) break
  }
  return { summary, suggestions }
}

function resultFromMessage(message: unknown): unknown {
  if (!isRecord(message) || !Array.isArray(message.content)) return null
  const blocks = message.content.filter(isRecord)
  const tool = blocks.find((block) => block.type === 'tool_use' && block.name === roomCheckTool.name)
  if (tool) return tool.input
  const text = blocks
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text as string)
    .join('')
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

export async function callRoomCheck(request: RoomCheckRequest, config: ClaudeConfig): Promise<unknown> {
  const prompt = buildRoomPrompt(request)
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 1500,
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.content }],
      tools: [roomCheckTool],
      tool_choice: { type: 'auto' },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  // The status only: some gateway errors echo part of the key.
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return resultFromMessage(await response.json())
}

interface Deps {
  config?: ClaudeConfig | null
  call?: typeof callRoomCheck
  now?: () => number
  log?: Pick<Console, 'info' | 'warn'>
  maxCallsPer10Minutes?: number
}

export function createRoomCheckRoutes(deps: Deps = {}) {
  const call = deps.call ?? callRoomCheck
  const now = deps.now ?? Date.now
  const log = deps.log ?? console
  const limit = deps.maxCallsPer10Minutes ?? 30
  const calls: number[] = []
  const config = () => (deps.config === undefined ? readClaudeConfig() : deps.config)

  return new Hono()
    .get('/', (c) => c.json({ available: config() !== null }))
    .post('/', async (c) => {
      const settings = config()
      if (!settings) return c.json({ error: 'Claude is not configured.' }, 503)
      const request = parseRoomCheckRequest(await c.req.json().catch(() => null))
      if (!request) return c.json({ error: 'Expected a photo (JPEG, PNG or WebP under 1 MB) and a room.' }, 400)

      const t = now()
      while (calls.length && t - calls[0] > 10 * 60_000) calls.shift()
      if (calls.length >= limit) return c.json({ error: 'Too many photo checks. Try again in a few minutes.' }, 429)
      calls.push(t)

      try {
        const result = parseRoomCheck(await call(request, settings))
        if (!result) throw new Error('unusable reply')
        log.info(`[room-check] Claude checked a ${request.room.toLowerCase()} photo: ${result.suggestions.length} items.`)
        return c.json(result)
      } catch (error) {
        log.warn(`[room-check] Claude failed (${error instanceof Error ? error.message : String(error)}).`)
        return c.json({ error: 'Claude could not check this photo. Try again, or use the checklist.' }, 502)
      }
    })
}
