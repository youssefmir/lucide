// POST /api/pathway (issue 10): the priority actions of the result screen, written by Claude.
//
// The code decides, Claude writes. The statuses, the priorities and the facts of each pathway
// are computed in code (server/pathways.ts); Claude only turns them into short text. The prompt
// holds scores and answers only: no audio, no video, no names, no free text from the browser.
//
// Claude runs behind the Qovery AI gateway (LiteLLM in front of Claude Sonnet on Amazon
// Bedrock), which speaks the Anthropic Messages API. Plain fetch, no SDK: the project adds no
// npm package. Configuration (issue 02): ANTHROPIC_BASE_URL, ANTHROPIC_API_KEY (the App key), or
// HACKATHON_AI_BASE_URL and HACKATHON_AI_KEY as in Qovery's guide,
// and CLAUDE_MODEL (claude-sonnet). Locally, start the server with `--env-file=.env`.
//
// When the key is missing, the call fails, or Claude's text breaks a rule, the template of
// server/pathways.ts writes the plan instead, so the demo never breaks.

import { Hono } from 'hono'
import { getLever, LEVERS, type LeverId, type LeverStatus } from '../../src/levers.ts'
import {
  describeMeasurement,
  LIFE_STAGES,
  parsePathwayRequest,
  PATHWAYS,
  shareSentence,
  templateAction,
  templateHeadline,
  templatePlan,
  type PathwayAction,
  type PathwayMember,
  type PathwayPlan,
  type PathwayRequest,
} from '../pathways.ts'

// Configuration.

export interface ClaudeConfig {
  baseUrl: string
  apiKey: string
  model: string
}

type Env = Record<string, string | undefined>

/**
 * Null when there is no key. Tests never spend the gateway budget unless LUCIDE_LIVE_CLAUDE=1.
 * Qovery's hackathon guide names the gateway HACKATHON_AI_BASE_URL and HACKATHON_AI_KEY: they are
 * read when the ANTHROPIC_* names are not set.
 */
export function readClaudeConfig(env: Env = process.env): ClaudeConfig | null {
  const apiKey = env.ANTHROPIC_API_KEY?.trim() || env.HACKATHON_AI_KEY?.trim()
  if (!apiKey) return null
  if (env.VITEST && env.LUCIDE_LIVE_CLAUDE !== '1') return null
  const baseUrl = env.ANTHROPIC_BASE_URL?.trim() || env.HACKATHON_AI_BASE_URL?.trim()
  return {
    baseUrl: (baseUrl || 'https://api.anthropic.com').replace(/\/+$/, ''),
    apiKey,
    model: env.CLAUDE_MODEL?.trim() || 'claude-sonnet',
  }
}

// The prompt.

export const SYSTEM_PROMPT = `You write the care plan that ends Lucide, a check-up that helps members of Alan, a French health insurer, look after their memory.

Write in English, like a good GP who also works at Alan: sure of the facts, brief, warm, never alarmist. Talk to the member as "you". Be assertive: sell Alan's care with confidence, because the care is real. Never invent an Alan service.

Rules:
- Use only the facts in the message. Never add a figure, a price, a service or a medical claim that is not there. Give no figure about Alan Clinic.
- Shares are population figures. Write them as the facts do: "7.0 % of dementia cases are linked to hearing loss". Never write "your risk", and never give a personal risk percentage.
- Say "linked to" or "associated with". Never say that an action prevents dementia or lowers a risk.
- Lucide is an orientation check-up. The doctor diagnoses; Lucide points to the doctor. Never write that Lucide or a test diagnoses, detects, screens for, predicts, treats or monitors anything.
- Each action names the doctor from "Who to see" in a step, when there is one, and says what Alan covers in alanCovers.
- Frame each action as a gain: easy conversations, staying sharp, feeling well.
- For hearing, talk about conversations and dinners with friends. Never talk about deafness, and never call hearing aids invisible.
- Say "a person living with dementia". Never "sufferer", "victim", "senile" or "demented".
- Name Alan services exactly as the facts do. Copy each button label exactly into cta.
- Keep the English gloss after a French term, as the facts write it: "100 % Santé (France's zero out-of-pocket scheme)".
- Plain English, in the member's words, the most important point first. Short sentences, none over 25 words.
- No dashes (em or en dashes): use a full stop, a comma or a colon.
- No "not X but Y" contrasts, no lists of three for rhythm, no one-line closers.
- No sales adjectives (stunning, groundbreaking, revolutionary) and no stock AI words (crucial, key, seamless, empower, unlock, journey, robust, elevate, delve, vibrant).
- No emoji, no markdown, no exclamation marks.

The plan:
- headline: one sentence under 12 words that names the first priority.
- One action per priority lever, in the order given, with its leverId.
- Each action follows the suggested action and first step of its lever. You may reword them.
- title: under 8 words, starting with a verb.
- why: one or two sentences. Start with the share, then say what Lucide measured.
- steps: two or three short steps the member can take this month, not numbered.
- alanCovers: one or two sentences, from "What Alan covers".

Answer only by calling the write_plan tool.`

export interface PathwayPrompt {
  system: string
  user: string
  leverIds: LeverId[]
}

const ORDINALS = ['First', 'Second', 'Third'] as const

const STATUS_WORDS: Record<LeverStatus, string> = {
  orange: 'orange, act on it',
  unknown: "unknown: not filled in, or the member doesn't know",
  green: 'green, fine',
}

function memberLine(member: PathwayMember): string {
  const who = member.sex === 'male' ? 'a man' : member.sex === 'female' ? 'a woman' : 'an Alan member'
  const age = member.ageBand?.replace(/^(\d{2})-(\d{2})$/, 'aged $1 to $2').replace(/^(\d{2})\+$/, 'aged $1 or over')
  return age ? `${who} ${age}` : who
}

/** The user message: the coded facts of each priority lever, and nothing else. */
export function buildPathwayPrompt(request: PathwayRequest): PathwayPrompt {
  const lines = [
    `Member: ${memberLine(request.member)}.`,
    'Shares: Lancet Commission on dementia 2024, population figures.',
  ]
  request.priorityActions.forEach((id, i) => {
    const lever = getLever(id)
    const pathway = PATHWAYS[id]
    const status = request.statuses[id]
    // The code picks the action: act on an orange lever, find out about an unknown one.
    const action = pathway.template[status === 'orange' ? 'orange' : 'unknown']
    lines.push(
      '',
      `${ORDINALS[i]} priority. leverId: ${id}`,
      `Lever: ${lever.label}. ${shareSentence(id)} ${LIFE_STAGES[lever.lifeStage]}`,
      `Status: ${STATUS_WORDS[status]}.`,
      `What Lucide measured: ${describeMeasurement(id, status, request.results)}`,
      `Suggested action: ${action.title}. First step: ${action.steps[0]}`,
      `Who to see: ${pathway.whoToSee}`,
      ...(pathway.service ? [`Alan service: ${pathway.service}.`] : []),
      ...pathway.facts.map((fact) => `Fact: ${fact}`),
      `What Alan covers: ${pathway.covers}`,
      pathway.cta ? `Button label, copy it exactly into cta: ${pathway.cta}` : 'No button: leave cta empty.',
    )
  })
  const fine = LEVERS.filter((l) => request.statuses[l.id] === 'green').map((l) => l.label)
  if (fine.length > 0) lines.push('', `Fine already (green): ${fine.join(', ')}.`)
  lines.push('', 'Write the plan with the write_plan tool.')
  return { system: SYSTEM_PROMPT, user: lines.join('\n'), leverIds: request.priorityActions }
}

/** The structured output: Claude answers by calling this tool. */
export function writePlanTool(leverIds: LeverId[]) {
  return {
    name: 'write_plan',
    description: 'Give the member their care plan: a headline, and one action per priority lever in the given order.',
    input_schema: {
      type: 'object',
      properties: {
        headline: { type: 'string', description: 'One sentence under 12 words.' },
        actions: {
          type: 'array',
          description: 'One action per priority lever, in the given order.',
          items: {
            type: 'object',
            properties: {
              leverId: { type: 'string', enum: leverIds },
              title: { type: 'string', description: 'Under 6 words, starting with a verb.' },
              why: { type: 'string', description: 'One sentence under 20 words: what Lucide measured, or the share.' },
              steps: {
                type: 'array',
                items: { type: 'string' },
                description: 'Two or three steps, each under 12 words, not numbered.',
              },
              alanCovers: { type: 'string', description: 'One sentence under 25 words, from What Alan covers.' },
              cta: { type: 'string', description: 'The button label, copied exactly. Empty when there is none.' },
            },
            required: ['leverId', 'title', 'why', 'steps', 'alanCovers', 'cta'],
            additionalProperties: false,
          },
        },
      },
      required: ['headline', 'actions'],
      additionalProperties: false,
    },
  }
}

// The call.

export const CLAUDE_TIMEOUT_MS = 30_000

export class ClaudeError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads the plan from a Messages API reply: the write_plan tool call, or JSON in the text. */
export function planFromMessage(message: unknown): unknown {
  if (!isRecord(message) || !Array.isArray(message.content)) throw new ClaudeError('unexpected reply')
  if (message.stop_reason === 'refusal') throw new ClaudeError('Claude declined the request')
  const blocks = message.content.filter(isRecord)
  const tool = blocks.find((block) => block.type === 'tool_use' && block.name === 'write_plan')
  if (tool) return tool.input
  const text = blocks
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('')
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {
      // Fall through.
    }
  }
  throw new ClaudeError(`no plan in the reply (stop reason: ${String(message.stop_reason)})`)
}

/**
 * One call to the Anthropic Messages API through the gateway, as Claude Code makes it:
 * x-api-key and anthropic-version 2023-06-01. tool_choice stays "auto": Claude Sonnet 5.5,
 * the gateway's claude-sonnet, rejects a forced tool choice. No sampling parameters either.
 */
export async function callClaude(prompt: PathwayPrompt, config: ClaudeConfig): Promise<unknown> {
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 4000,
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
      tools: [writePlanTool(prompt.leverIds)],
      tool_choice: { type: 'auto' },
    }),
    signal: AbortSignal.timeout(CLAUDE_TIMEOUT_MS),
  })
  if (!response.ok) {
    // Log the status and the error type only: some gateway errors echo part of the key.
    const type = await response
      .json()
      .then((body: unknown) => (isRecord(body) && isRecord(body.error) ? String(body.error.type) : ''))
      .catch(() => '')
    throw new ClaudeError(`HTTP ${response.status}${type ? ` ${type}` : ''}`)
  }
  return planFromMessage(await response.json())
}

// The checks on Claude's text.

/** Every figure in a text, normalised: "3,826" is 3826, "7.0" is 7. */
export function figuresIn(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((raw) =>
    /^\d{1,3}(,\d{3})+$/.test(raw) ? String(Number(raw.replace(/,/g, ''))) : String(Number(raw.replace(',', '.'))),
  )
}

/** The figures of a text that are not in the facts given to Claude. */
export function unlistedFigures(text: string, allowed: ReadonlySet<string>): string[] {
  return figuresIn(text).filter((figure) => !allowed.has(figure))
}

/** Wordings the project never uses (docs/COPY.md): a personal risk, a promise, stigma. */
const FORBIDDEN = [
  /\byour (?:own |personal )?risks?\b/i,
  /\b(?:lowers?|lowering|reduces?|reducing|cuts?|cutting|halves?|halving|prevents?|preventing)\b[^.]{0,30}\b(?:risks?|dementia)\b/i,
  /\b(?:sufferers?|victims?|senile|demented)\b/i,
]

/**
 * Claude's text with the house style applied (no markdown, no dashes, no-break spaces before %),
 * or null when it breaks a rule: a figure that is not in the facts, a forbidden wording, or a
 * text that is empty or too long. A null field falls back to the template.
 */
export function cleanText(value: unknown, allowed: ReadonlySet<string>, maxLength = 400): string | null {
  if (typeof value !== 'string') return null
  const text = value
    .replace(/\*\*|__|`/g, '')
    .replace(/\s*[\u2013\u2014]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(\d) ?%/g, '$1\u00a0%')
  if (!text || text.length > maxLength) return null
  if (FORBIDDEN.some((pattern) => pattern.test(text))) return null
  if (unlistedFigures(text, allowed).length > 0) return null
  return text
}

/**
 * Claude's draft, checked field by field against the template: the lever order and the button
 * labels always come from the code, and any field that breaks a rule is replaced.
 */
export function mergePlan(draft: unknown, prompt: PathwayPrompt, request: PathwayRequest): {
  plan: PathwayPlan
  dropped: number
} {
  const allowed = new Set(figuresIn(prompt.user))
  const drafts = isRecord(draft) && Array.isArray(draft.actions) ? draft.actions.filter(isRecord) : []
  let fromClaude = 0
  let dropped = 0
  const pick = (value: unknown, fallback: string, maxLength?: number) => {
    const text = cleanText(value, allowed, maxLength)
    if (text) fromClaude++
    else dropped++
    return text ?? fallback
  }

  const actions = request.priorityActions.map((id): PathwayAction => {
    const template = templateAction(request, id)
    const raw = drafts.find((action) => action.leverId === id)
    if (!raw) {
      dropped++
      return template
    }
    const steps = (Array.isArray(raw.steps) ? raw.steps : [])
      .map((step) => cleanText(step, allowed, 240))
      .filter((step): step is string => step !== null)
      .slice(0, 4)
    if (steps.length > 0) fromClaude++
    else dropped++
    return {
      leverId: id,
      title: pick(raw.title, template.title, 80),
      why: pick(raw.why, template.why),
      steps: steps.length > 0 ? steps : template.steps,
      alanCovers: pick(raw.alanCovers, template.alanCovers, 500),
      cta: PATHWAYS[id].cta,
    }
  })

  const headline = pick(isRecord(draft) ? draft.headline : undefined, templateHeadline(request), 120)
  return { plan: { headline, actions, source: fromClaude > 0 ? 'claude' : 'template' }, dropped }
}

// The writer: Claude when it can, the template otherwise.

export interface PathwayDeps {
  /** Default: read from the environment on each request. Null means no Claude. */
  config?: ClaudeConfig | null
  callModel?: (prompt: PathwayPrompt, config: ClaudeConfig) => Promise<unknown>
  log?: Pick<Console, 'info' | 'warn'>
  /** Protects the App key's budget: past this many Claude calls in 10 minutes, the template writes. */
  maxCallsPer10Minutes?: number
  now?: () => number
}

const WINDOW_MS = 10 * 60_000
const CACHE_SIZE = 200

export function createPathwayWriter(deps: PathwayDeps = {}) {
  const { callModel = callClaude, log = console, maxCallsPer10Minutes = 40, now = Date.now } = deps
  const cache = new Map<string, PathwayPlan>()
  const inFlight = new Map<string, Promise<PathwayPlan>>()
  const calls: number[] = []
  let saidNoKey = false

  function underLimit(): boolean {
    const t = now()
    while (calls.length > 0 && t - calls[0] > WINDOW_MS) calls.shift()
    if (calls.length >= maxCallsPer10Minutes) return false
    calls.push(t)
    return true
  }

  async function write(request: PathwayRequest, config: ClaudeConfig, key: string): Promise<PathwayPlan> {
    const prompt = buildPathwayPrompt(request)
    const started = now()
    try {
      const { plan, dropped } = mergePlan(await callModel(prompt, config), prompt, request)
      const seconds = ((now() - started) / 1000).toFixed(1)
      log.info(`[pathway] Claude wrote the plan in ${seconds} s${dropped ? `, ${dropped} fields from the template` : ''}.`)
      cache.set(key, plan)
      if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value as string)
      return plan
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      log.warn(`[pathway] Claude failed (${reason}): the template writes the plan.`)
      return templatePlan(request)
    }
  }

  return async function writePathway(request: PathwayRequest): Promise<PathwayPlan> {
    if (request.priorityActions.length === 0) return templatePlan(request)
    const config = deps.config === undefined ? readClaudeConfig() : deps.config
    if (!config) {
      if (!saidNoKey) log.info('[pathway] No ANTHROPIC_API_KEY: the template writes the plans.')
      saidNoKey = true
      return templatePlan(request)
    }
    // Same check-up, same plan: from the cache, or from the call already on its way.
    const key = JSON.stringify(request)
    const known = cache.get(key) ?? inFlight.get(key)
    if (known) return known
    if (!underLimit()) {
      log.warn('[pathway] Too many Claude calls in 10 minutes: the template writes the plan.')
      return templatePlan(request)
    }
    const pending = write(request, config, key).finally(() => inFlight.delete(key))
    inFlight.set(key, pending)
    return pending
  }
}

const writePathway = createPathwayWriter()

/** Mounted at /api/pathway by server/app.ts. */
export const pathway = new Hono().post('/', async (c) => {
  const request = parsePathwayRequest(await c.req.json().catch(() => null))
  if (!request) return c.json({ error: 'Expected a JSON object.' }, 400)
  return c.json(await writePathway(request))
})
