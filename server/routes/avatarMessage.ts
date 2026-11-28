// POST /api/avatar-message: the avatar speaks first. One short line that points the member to the
// next thing worth doing today (Alan's Mo challenge: speak first, at the right moment).
//
// The code decides, Claude writes: the screen sends the facts the code computed (the checks and
// their state, today's quest, the streak), never a name or free text. Claude turns them into one
// warm line; a template writes it when Claude is unavailable or breaks a rule.

import { Hono } from 'hono'
import { readClaudeConfig, unlistedFigures, figuresIn, type ClaudeConfig } from './pathway.ts'

const ZONE_LABELS = {
  memory: 'memory',
  hearing: 'hearing',
  vision: 'vision',
  heart: 'blood pressure',
  breathing: 'breathing',
  bloodSugar: 'blood sugar',
  sleep: 'sleep',
  falls: 'falls',
} as const
type ZoneId = keyof typeof ZONE_LABELS
type ZoneState = 'todo' | 'done' | 'act'
const QUEST_KINDS = ['rest', 'drift', 'walk', 'keep', 'none'] as const
type QuestKind = (typeof QUEST_KINDS)[number]

export interface AvatarMessageRequest {
  zones: Record<ZoneId, ZoneState>
  quest: { kind: QuestKind; title: string }
  streakMonths: number
}

export interface AvatarMessage {
  message: string
  source: 'claude' | 'template'
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function parseAvatarMessageRequest(body: unknown): AvatarMessageRequest | null {
  if (!isRecord(body) || !isRecord(body.zones) || !isRecord(body.quest)) return null
  const zones = {} as Record<ZoneId, ZoneState>
  for (const id of Object.keys(ZONE_LABELS) as ZoneId[]) {
    const state = body.zones[id]
    if (state !== 'todo' && state !== 'done' && state !== 'act') return null
    zones[id] = state
  }
  const kind = body.quest.kind
  const title = body.quest.title
  if (!QUEST_KINDS.includes(kind as QuestKind) || typeof title !== 'string' || title.length > 80) return null
  const streakMonths = Number(body.streakMonths)
  if (!Number.isInteger(streakMonths) || streakMonths < 0 || streakMonths > 120) return null
  return { zones, quest: { kind: kind as QuestKind, title }, streakMonths }
}

function byState(request: AvatarMessageRequest, state: ZoneState) {
  return (Object.keys(ZONE_LABELS) as ZoneId[]).filter((id) => request.zones[id] === state).map((id) => ZONE_LABELS[id])
}

/** The line the template writes. Also the fallback for any rule Claude breaks. */
export function templateMessage(request: AvatarMessageRequest): string {
  const act = byState(request, 'act')
  const todo = byState(request, 'todo')
  if (request.quest.kind === 'rest') return 'Easy day today. A short stretch is enough, and rest counts too.'
  if (act.length) return `Your ${act[0]} check left you one step to take. It is the best use of five minutes today.`
  if (request.quest.kind === 'drift') return 'Your walking has slipped lately. Two short walks this week will bring it back.'
  if (todo.length) return `Next up: your ${todo[0]} check. It takes a few minutes, and it counts as much as any other.`
  return 'Every check is done. Today, just keep up the quest.'
}

export const AVATAR_SYSTEM_PROMPT = `You are the voice of Lucide, a prevention check-up in the app of Alan, a French health insurer. You speak first, once a day: one short line that tells the member the single most useful thing to do today.

Rules:
- Use only the facts given. Never add a figure, a service or a medical claim.
- One or two short sentences, 30 words at most in total. Talk to the member as "you". No name, no greeting.
- Pick one thing: a step left by a check, or today's quest, or the next check to do. After a short night, suggest an easy day: rest counts.
- Warm and plain. Never shame, never push, never alarm. No medical advice. Never write diagnose, detect, screen, predict, treat or monitor, and never "your risk".
- No dashes, no exclamation marks, no emoji, no markdown.

Answer by calling the write_message tool.`

export function buildAvatarPrompt(request: AvatarMessageRequest): string {
  const act = byState(request, 'act')
  const done = byState(request, 'done')
  const todo = byState(request, 'todo')
  return [
    `Today's quest (${request.quest.kind === 'rest' ? 'after a short night' : request.quest.kind}): ${request.quest.title}.`,
    `Checks with a step to take: ${act.join(', ') || 'none'}.`,
    `Checks done: ${done.join(', ') || 'none'}.`,
    `Checks to do: ${todo.join(', ') || 'none'}.`,
    `Monthly check-in streak: ${request.streakMonths}.`,
  ].join('\n')
}

const FORBIDDEN = [/\byour (?:own |personal )?risks?\b/i, /\b(diagnos|detect|screen|predict|treat|monitor)/i, /!/, /[—–]/]

/** Claude's line if it keeps every rule, else null. */
export function checkMessage(text: unknown, request: AvatarMessageRequest): string | null {
  if (typeof text !== 'string') return null
  const line = text.replace(/\s+/g, ' ').trim()
  if (!line || line.length > 220 || line.split(' ').length > 34) return null
  if (FORBIDDEN.some((pattern) => pattern.test(line))) return null
  const allowed = new Set(figuresIn(buildAvatarPrompt(request)))
  if (unlistedFigures(line, allowed).length) return null
  return line
}

const messageTool = {
  name: 'write_message',
  description: "Give the member today's line.",
  input_schema: {
    type: 'object',
    properties: { message: { type: 'string', description: 'One or two short sentences, 30 words at most.' } },
    required: ['message'],
    additionalProperties: false,
  },
}

export async function callAvatarClaude(request: AvatarMessageRequest, config: ClaudeConfig): Promise<unknown> {
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 400,
      system: AVATAR_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildAvatarPrompt(request) }],
      tools: [messageTool],
      tool_choice: { type: 'auto' },
    }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body = (await response.json()) as { content?: { type: string; name?: string; input?: { message?: unknown }; text?: string }[] }
  const blocks = Array.isArray(body.content) ? body.content : []
  const tool = blocks.find((b) => b.type === 'tool_use' && b.name === messageTool.name)
  return tool?.input?.message ?? blocks.filter((b) => b.type === 'text').map((b) => b.text).join(' ')
}

interface Deps {
  config?: ClaudeConfig | null
  call?: typeof callAvatarClaude
  log?: Pick<Console, 'warn'>
}

export function createAvatarMessageRoutes(deps: Deps = {}) {
  const call = deps.call ?? callAvatarClaude
  const log = deps.log ?? console
  const cache = new Map<string, AvatarMessage>()
  const calls: number[] = []

  return new Hono().post('/', async (c) => {
    const request = parseAvatarMessageRequest(await c.req.json().catch(() => null))
    if (!request) return c.json({ error: 'Expected the checks, the quest and the streak.' }, 400)
    const template: AvatarMessage = { message: templateMessage(request), source: 'template' }
    const config = deps.config === undefined ? readClaudeConfig() : deps.config
    if (!config) return c.json(template)

    const key = JSON.stringify(request)
    const known = cache.get(key)
    if (known) return c.json(known)
    const now = Date.now()
    while (calls.length && now - calls[0] > 10 * 60_000) calls.shift()
    if (calls.length >= 60) return c.json(template)
    calls.push(now)

    try {
      const line = checkMessage(await call(request, config), request)
      const answer: AvatarMessage = line ? { message: line, source: 'claude' } : template
      cache.set(key, answer)
      if (cache.size > 200) cache.delete(cache.keys().next().value as string)
      return c.json(answer)
    } catch (error) {
      log.warn(`[avatar-message] Claude failed (${error instanceof Error ? error.message : String(error)}): template.`)
      return c.json(template)
    }
  })
}
