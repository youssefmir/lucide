import { describe, expect, it } from 'vitest'
import { initialStatuses } from '../../levers'
import { parsePathwayRequest } from '../../../server/pathways'
import { bmiFromAnswers, buildPathwayRequest, memberOf, pathwayResults, phq2FromAnswers } from './request'

describe('the pathway request', () => {
  it('computes the BMI from height and weight', () => {
    expect(bmiFromAnswers({ height_cm: 180, weight_kg: 81 })).toBe(25)
    expect(bmiFromAnswers({ height_cm: 180 })).toBeUndefined()
    expect(bmiFromAnswers({ height_cm: 'unknown', weight_kg: 81 })).toBeUndefined()
  })

  it('adds up the two PHQ-2 items', () => {
    expect(phq2FromAnswers({ phq2_down: 2, phq2_interest: 1, ldl: 'yes' })).toBe(3)
    expect(phq2FromAnswers({ phq2_down: 2 })).toBeUndefined()
    expect(phq2FromAnswers({ phq2_down: 2, phq2_interest: 'unknown' })).toBeUndefined()
  })

  it('keeps numbers only', () => {
    expect(pathwayResults({ answers: { ldl: 'yes' }, dailySteps: 3372, pm25Place: 'Paris', pm25Today: 9 })).toEqual({
      dailySteps: 3372,
    })
  })

  it('knows the demo members, and nothing else about anyone', () => {
    expect(memberOf('U0211')).toEqual({ sex: 'male', ageBand: '50-59' })
    expect(memberOf('U0123')).toEqual({})
  })

  it('builds a body the server accepts as is', () => {
    const statuses = { ...initialStatuses(), hearing: 'orange' as const, smoking: 'green' as const }
    const body = buildPathwayRequest({
      memberId: 'U0875',
      statuses,
      results: { answers: {}, hearingSrt: -5.8, visionLogMar: 0.1 },
    })
    expect(body.priorityActions).toEqual(['hearing', 'ldl', 'isolation'])
    expect(parsePathwayRequest(JSON.parse(JSON.stringify(body)))).toEqual(body)
  })
})
