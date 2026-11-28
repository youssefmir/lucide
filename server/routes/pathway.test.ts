import { describe, expect, it, vi } from 'vitest'
import { LEVER_IDS, type LeverStatuses } from '../../src/levers'
import { PATHWAYS, templatePlan, type PathwayRequest } from '../pathways'
import {
  buildPathwayPrompt,
  cleanText,
  createPathwayWriter,
  figuresIn,
  mergePlan,
  pathway,
  planFromMessage,
  readClaudeConfig,
  unlistedFigures,
  writePlanTool,
  type ClaudeConfig,
} from './pathway'

const statuses = {
  ...(Object.fromEntries(LEVER_IDS.map((id) => [id, 'green'])) as LeverStatuses),
  hearing: 'orange',
  ldl: 'unknown',
  inactivity: 'orange',
} as LeverStatuses

const request: PathwayRequest = {
  member: { sex: 'male', ageBand: '50-59' },
  statuses,
  priorityActions: ['hearing', 'inactivity', 'ldl'],
  results: { hearingSrt: -5.8, dailySteps: 3372 },
}

const config: ClaudeConfig = { baseUrl: 'https://gateway.test', apiKey: 'test-key', model: 'claude-sonnet' }
const quiet = { info: () => {}, warn: () => {} }

/** A draft as Claude writes it, valid against the facts of `request`. */
function goodDraft() {
  return {
    headline: 'Start with your hearing, for easy conversations.',
    actions: [
      {
        leverId: 'hearing',
        title: 'Book a hearing check',
        why: '7.0 % of dementia cases are linked to hearing loss. Your test suggests a check.',
        steps: ['Find an ENT on Alan Map.', 'Ask about class I hearing aids: €0 with 100 % Santé.'],
        alanCovers: 'Class I hearing aids cost you €0, capped at €950 per ear.',
        cta: 'Find an ENT on Alan Map',
      },
      {
        leverId: 'inactivity',
        title: 'Walk a little more',
        why: '2.4 % of dementia cases are linked to physical inactivity. You walk 3,372 steps a day.',
        steps: ['Aim for 3,826 steps a day first.'],
        alanCovers: 'Alan Play turns your steps into points.',
        cta: 'Join an Alan Play step challenge',
      },
      {
        leverId: 'ldl',
        title: 'Get your cholesterol tested',
        why: '6.9 % of dementia cases are linked to high LDL cholesterol.',
        steps: ['Book a video consultation at Alan Clinic.'],
        alanCovers: 'Alan Clinic is in your Alan app.',
        cta: 'Book a video consultation at Alan Clinic',
      },
    ],
  }
}

describe('readClaudeConfig', () => {
  it('needs a key', () => {
    expect(readClaudeConfig({})).toBeNull()
    expect(readClaudeConfig({ ANTHROPIC_API_KEY: '  ' })).toBeNull()
  })

  it('reads the gateway settings', () => {
    expect(readClaudeConfig({ ANTHROPIC_API_KEY: 'k', ANTHROPIC_BASE_URL: 'https://x.qovery.dev/' })).toEqual({
      baseUrl: 'https://x.qovery.dev',
      apiKey: 'k',
      model: 'claude-sonnet',
    })
    expect(readClaudeConfig({ ANTHROPIC_API_KEY: 'k', CLAUDE_MODEL: 'claude-haiku' })?.model).toBe('claude-haiku')
  })

  it("reads the names of Qovery's hackathon guide when the Anthropic ones are not set", () => {
    expect(readClaudeConfig({ HACKATHON_AI_KEY: 'h', HACKATHON_AI_BASE_URL: 'https://gw.qovery.dev/' })).toEqual({
      baseUrl: 'https://gw.qovery.dev',
      apiKey: 'h',
      model: 'claude-sonnet',
    })
    expect(readClaudeConfig({ ANTHROPIC_API_KEY: 'k', HACKATHON_AI_KEY: 'h' })?.apiKey).toBe('k')
  })

  it('never calls the gateway from the tests unless asked to', () => {
    expect(readClaudeConfig({ ANTHROPIC_API_KEY: 'k', VITEST: 'true' })).toBeNull()
    expect(readClaudeConfig({ ANTHROPIC_API_KEY: 'k', VITEST: 'true', LUCIDE_LIVE_CLAUDE: '1' })).not.toBeNull()
  })
})

describe('buildPathwayPrompt', () => {
  const prompt = buildPathwayPrompt(request)

  it('holds the coded facts of each priority, in order', () => {
    const at = (text: string) => prompt.user.indexOf(text)
    expect(at('leverId: hearing')).toBeLessThan(at('leverId: inactivity'))
    expect(at('leverId: inactivity')).toBeLessThan(at('leverId: ldl'))
    expect(prompt.user).toContain('7.0\u00a0% of dementia cases are linked to hearing loss.')
    expect(prompt.user).toContain(PATHWAYS.hearing.covers)
    expect(prompt.user).toContain('copy it exactly into cta: Find an ENT on Alan Map')
    expect(prompt.user).toContain('5.8 dB quieter than the noise')
    expect(prompt.user).toContain('Member: a man aged 50 to 59.')
    expect(prompt.leverIds).toEqual(['hearing', 'inactivity', 'ldl'])
  })

  it('suggests the coded action: act on an orange lever, find out about an unknown one', () => {
    expect(prompt.user).toContain('Suggested action: Get your hearing checked.')
    expect(prompt.user).toContain('Suggested action: Get your cholesterol tested.')
  })

  it('leaves out the facts of the other levers', () => {
    expect(prompt.user).not.toContain(PATHWAYS.vision.covers)
    expect(prompt.user).not.toContain('leverId: vision')
  })

  it('asks for the voice of docs/COPY.md', () => {
    expect(prompt.system).toMatch(/good GP who also works at Alan/)
    expect(prompt.system).toMatch(/Never write "your risk"/)
    expect(prompt.system).toMatch(/No dashes/)
  })

  it('constrains the tool to the priority levers', () => {
    const tool = writePlanTool(prompt.leverIds)
    expect(tool.input_schema.properties.actions.items.properties.leverId.enum).toEqual(['hearing', 'inactivity', 'ldl'])
  })
})

describe('the figure check', () => {
  it('normalises figures', () => {
    expect(figuresIn('3,826 steps, 7.0 %, €950 and 78,430 adults')).toEqual(['3826', '7', '950', '78430'])
  })

  it('finds the figures that are not in the facts', () => {
    const allowed = new Set(['3826', '7'])
    expect(unlistedFigures('Walk 3,826 steps: 7.0 % of cases.', allowed)).toEqual([])
    expect(unlistedFigures('Walk 10,000 steps to cut 30 % of cases.', allowed)).toEqual(['10000', '30'])
  })
})

describe('cleanText', () => {
  const allowed = new Set(['7', '950'])

  it('applies the house style', () => {
    expect(cleanText('**Hearing** comes first \u2014 it is 7 %  of cases.', allowed)).toBe(
      'Hearing comes first, it is 7\u00a0% of cases.',
    )
  })

  it('rejects invented figures, personal risks and stigma', () => {
    expect(cleanText('Save €1,200 on hearing aids.', allowed)).toBeNull()
    expect(cleanText('This lowers your risk.', allowed)).toBeNull()
    expect(cleanText('Walking reduces the risk of dementia.', allowed)).toBeNull()
    expect(cleanText('Hearing aids prevent dementia.', allowed)).toBeNull()
    expect(cleanText('Unlike dementia sufferers, you can act.', allowed)).toBeNull()
  })

  it('rejects empty, long or non-text values', () => {
    expect(cleanText('   ', allowed)).toBeNull()
    expect(cleanText(42, allowed)).toBeNull()
    expect(cleanText('x'.repeat(50), allowed, 20)).toBeNull()
  })
})

describe('planFromMessage', () => {
  it('reads the write_plan tool call', () => {
    const message = { stop_reason: 'tool_use', content: [{ type: 'tool_use', name: 'write_plan', input: { headline: 'h' } }] }
    expect(planFromMessage(message)).toEqual({ headline: 'h' })
  })

  it('falls back to JSON in the text', () => {
    const message = { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Here: {"headline":"h","actions":[]}' }] }
    expect(planFromMessage(message)).toEqual({ headline: 'h', actions: [] })
  })

  it('throws on a refusal or a reply without a plan', () => {
    expect(() => planFromMessage({ stop_reason: 'refusal', content: [] })).toThrow(/declined/)
    expect(() => planFromMessage({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Sorry.' }] })).toThrow()
    expect(() => planFromMessage('nope')).toThrow()
  })
})

describe('mergePlan', () => {
  const prompt = buildPathwayPrompt(request)

  it('keeps a valid draft, in the order of the priorities', () => {
    const draft = goodDraft()
    draft.actions.reverse()
    const { plan, dropped } = mergePlan(draft, prompt, request)
    expect(dropped).toBe(0)
    expect(plan.source).toBe('claude')
    expect(plan.actions.map((a) => a.leverId)).toEqual(['hearing', 'inactivity', 'ldl'])
    expect(plan.actions[0].title).toBe('Book a hearing check')
  })

  it('always takes the button labels from the code', () => {
    const draft = goodDraft()
    draft.actions[0].cta = 'Buy hearing aids now'
    expect(mergePlan(draft, prompt, request).plan.actions[0].cta).toBe('Find an ENT on Alan Map')
  })

  it('replaces a field that breaks a rule, and a missing action, with the template', () => {
    const draft = goodDraft()
    draft.actions[0].alanCovers = 'Hearing aids are free up to €2,000.'
    draft.actions[1].steps = ['Walk 10,000 steps to halve your risk.']
    draft.actions.pop()
    const template = templatePlan(request)
    const { plan, dropped } = mergePlan(draft, prompt, request)
    expect(plan.actions[0].alanCovers).toBe(template.actions[0].alanCovers)
    expect(plan.actions[0].title).toBe('Book a hearing check')
    expect(plan.actions[1].steps).toEqual(template.actions[1].steps)
    expect(plan.actions[2]).toEqual(template.actions[2])
    expect(dropped).toBe(3)
    expect(plan.source).toBe('claude')
  })

  it('falls back to the whole template when the draft is unusable', () => {
    expect(mergePlan('nonsense', prompt, request).plan).toEqual(templatePlan(request))
  })
})

describe('createPathwayWriter', () => {
  it('uses the template without a key, and says so once', async () => {
    const log = { info: vi.fn(), warn: vi.fn() }
    const callModel = vi.fn()
    const write = createPathwayWriter({ config: null, callModel, log })
    expect(await write(request)).toEqual(templatePlan(request))
    await write(request)
    expect(callModel).not.toHaveBeenCalled()
    expect(log.info).toHaveBeenCalledTimes(1)
  })

  it('lets Claude write, and caches the plan', async () => {
    const callModel = vi.fn(async () => goodDraft())
    const write = createPathwayWriter({ config, callModel, log: quiet })
    const [a, b] = await Promise.all([write(request), write(request)])
    const c = await write(request)
    expect(a.source).toBe('claude')
    expect(b).toEqual(a)
    expect(c).toEqual(a)
    expect(callModel).toHaveBeenCalledTimes(1)
  })

  it('falls back to the template when the call fails, and logs it', async () => {
    const log = { info: vi.fn(), warn: vi.fn() }
    const write = createPathwayWriter({ config, callModel: async () => Promise.reject(new Error('HTTP 401')), log })
    expect(await write(request)).toEqual(templatePlan(request))
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 401'))
  })

  it('stops calling Claude past the budget guard', async () => {
    const callModel = vi.fn(async () => goodDraft())
    const write = createPathwayWriter({ config, callModel, log: quiet, maxCallsPer10Minutes: 1 })
    expect((await write(request)).source).toBe('claude')
    const other = { ...request, results: { dailySteps: 1000 } }
    expect((await write(other)).source).toBe('template')
    expect(callModel).toHaveBeenCalledTimes(1)
  })

  it('never calls Claude when every lever is green', async () => {
    const callModel = vi.fn()
    const write = createPathwayWriter({ config, callModel, log: quiet })
    const plan = await write({ ...request, priorityActions: [] })
    expect(plan.actions).toEqual([])
    expect(callModel).not.toHaveBeenCalled()
  })
})

describe('POST /api/pathway', () => {
  const post = (body: string) =>
    pathway.request('/', { method: 'POST', headers: { 'content-type': 'application/json' }, body })

  it('answers with a plan, from the template in the tests', async () => {
    const res = await post(JSON.stringify({ statuses, priorityActions: ['hearing', 'inactivity', 'ldl'] }))
    expect(res.status).toBe(200)
    const plan = await res.json()
    expect(plan.source).toBe('template')
    expect(plan.actions.map((a: { leverId: string }) => a.leverId)).toEqual(['hearing', 'inactivity', 'ldl'])
    expect(plan.actions[0].cta).toBe('Find an ENT on Alan Map')
  })

  it('rejects a body that is not a JSON object', async () => {
    expect((await post('not json')).status).toBe(400)
    expect((await post('[1]')).status).toBe(400)
  })
})
