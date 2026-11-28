import { describe, expect, it } from 'vitest'
import { initialStatuses } from '../../levers'
import { parsePathwayRequest } from '../../../server/pathways'
import { buildPathwayRequest, memberOf, pathwayResults } from './request'

describe('the pathway request', () => {
  it('takes the BMI and the PHQ-2 score from the questionnaire answers', () => {
    expect(pathwayResults({ answers: { height_cm: 180, weight_kg: 81, phq2_down: 2, phq2_interest: 1 } })).toEqual({
      bmi: 25,
      phq2: 3,
    })
  })

  it('leaves them out when the member skipped the questions', () => {
    const answers = { height_cm: 180, weight_kg: 81, body_skip: 'yes', phq2_down: 2, phq2_skip: 'yes' } as const
    expect(pathwayResults({ answers })).toEqual({})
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
