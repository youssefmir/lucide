import { describe, expect, it } from 'vitest'
import { initialCheckup, withAnswers } from '../../state/checkup'
import {
  answeredCount,
  bmi,
  checksToDo,
  depressionStatus,
  isAnswered,
  obesityStatus,
  parseHeightCm,
  parseWeightKg,
  phq2Score,
  QUESTIONNAIRE_LEVERS,
  questionnaireStatuses,
  YES_NO_LEVERS,
  yesNoStatus,
  type Answers,
} from './rules'

const phq2 = (interest?: number | 'unknown', down?: number | 'unknown', skip?: 'yes' | 'no'): Answers => ({
  ...(interest !== undefined && { phq2_interest: interest }),
  ...(down !== undefined && { phq2_down: down }),
  ...(skip && { phq2_skip: skip }),
})
const body = (height?: number | 'unknown', weight?: number | 'unknown', skip?: 'yes' | 'no'): Answers => ({
  ...(height !== undefined && { height_cm: height }),
  ...(weight !== undefined && { weight_kg: weight }),
  ...(skip && { body_skip: skip }),
})

describe('the questionnaire levers', () => {
  it('are the 10 levers no test measures, by share as on the circle', () => {
    expect(QUESTIONNAIRE_LEVERS).toEqual([
      'ldl',
      'isolation',
      'education',
      'depression',
      'tbi',
      'smoking',
      'diabetes',
      'hypertension',
      'obesity',
      'alcohol',
    ])
    expect(QUESTIONNAIRE_LEVERS).not.toContain('pollution')
    expect(YES_NO_LEVERS).toHaveLength(8)
  })
})

describe('one-tap questions', () => {
  it('turn orange on "yes", green on "no", unknown on "I don\'t know" or no answer', () => {
    expect(yesNoStatus('yes')).toBe('orange')
    expect(yesNoStatus('no')).toBe('green')
    expect(yesNoStatus('unknown')).toBe('unknown')
    expect(yesNoStatus(undefined)).toBe('unknown')
    expect(yesNoStatus(3)).toBe('unknown')
  })

  it('each set their own lever, keyed by the lever id', () => {
    for (const lever of YES_NO_LEVERS) {
      const statuses = questionnaireStatuses({ [lever]: 'yes' })
      expect(statuses[lever]).toBe('orange')
      expect(YES_NO_LEVERS.filter((other) => other !== lever).every((other) => statuses[other] === 'unknown')).toBe(true)
    }
  })
})

describe('PHQ-2 (depression)', () => {
  it('adds the two items, 0 to 3 each', () => {
    expect(phq2Score(phq2(1, 2))).toBe(3)
    expect(phq2Score(phq2(0, 0))).toBe(0)
  })

  it('turns orange from a score of 3 (Kroenke 2003)', () => {
    expect(depressionStatus(phq2(0, 0))).toBe('green')
    expect(depressionStatus(phq2(1, 1))).toBe('green')
    expect(depressionStatus(phq2(2, 1))).toBe('orange')
    expect(depressionStatus(phq2(3, 0))).toBe('orange')
    expect(depressionStatus(phq2(0, 3))).toBe('orange')
    expect(depressionStatus(phq2(3, 3))).toBe('orange')
  })

  it('stays unknown until both items are answered, or when skipped', () => {
    expect(phq2Score(phq2(3))).toBeNull()
    expect(depressionStatus(phq2(undefined, 2))).toBe('unknown')
    expect(depressionStatus(phq2(2, 2, 'yes'))).toBe('unknown')
    expect(depressionStatus(phq2(2, 2, 'no'))).toBe('orange')
    expect(depressionStatus(phq2(4, 0))).toBe('unknown')
    expect(depressionStatus({})).toBe('unknown')
  })
})

describe('BMI (obesity)', () => {
  it('is weight over height squared, to one decimal', () => {
    expect(bmi(body(175, 70))).toBe(22.9)
    expect(bmi(body(160, 77))).toBe(30.1)
  })

  it('turns orange from 30 (WHO definition)', () => {
    expect(obesityStatus(body(175, 70))).toBe('green')
    expect(obesityStatus(body(180, 97))).toBe('green') // 29.9
    expect(obesityStatus(body(180, 97.2))).toBe('orange') // 30.0
    expect(obesityStatus(body(160, 77))).toBe('orange')
  })

  it('stays unknown when a value is missing, implausible or skipped', () => {
    expect(obesityStatus(body(175))).toBe('unknown')
    expect(obesityStatus(body(175, 'unknown'))).toBe('unknown')
    expect(obesityStatus(body(17.5, 70))).toBe('unknown')
    expect(obesityStatus(body(175, 7))).toBe('unknown')
    expect(obesityStatus(body(175, 70, 'yes'))).toBe('unknown')
  })

  it('reads heights in cm or in metres, with a dot or a comma', () => {
    expect(parseHeightCm('175')).toBe(175)
    expect(parseHeightCm('1.75')).toBe(175)
    expect(parseHeightCm('1,68')).toBe(168)
    expect(parseHeightCm(' 182 ')).toBe(182)
    expect(parseHeightCm('')).toBeUndefined()
    expect(parseHeightCm('abc')).toBeUndefined()
    expect(parseWeightKg('72,5')).toBe(72.5)
    expect(parseWeightKg('-3')).toBeUndefined()
  })
})

describe('questionnaireStatuses', () => {
  it('sets all 10 levers, unknown when unanswered', () => {
    const statuses = questionnaireStatuses({})
    expect(Object.keys(statuses).sort()).toEqual([...QUESTIONNAIRE_LEVERS].sort())
    expect(Object.values(statuses).every((status) => status === 'unknown')).toBe(true)
  })

  it('combines the three kinds of card', () => {
    const statuses = questionnaireStatuses({
      ldl: 'unknown',
      isolation: 'no',
      education: 'no',
      tbi: 'no',
      smoking: 'yes',
      diabetes: 'no',
      hypertension: 'yes',
      alcohol: 'no',
      ...phq2(1, 0),
      ...body(172, 92),
    })
    expect(statuses).toEqual({
      ldl: 'unknown',
      isolation: 'green',
      education: 'green',
      depression: 'green',
      tbi: 'green',
      smoking: 'orange',
      diabetes: 'green',
      hypertension: 'orange',
      obesity: 'orange',
      alcohol: 'green',
    })
  })

  it('reads the answers as the check-up state stores them', () => {
    let state = withAnswers(initialCheckup(), { smoking: 'yes', height_cm: 178 })
    state = withAnswers(state, { weight_kg: 98 })
    expect(questionnaireStatuses(state.results.answers)).toMatchObject({ smoking: 'orange', obesity: 'orange' })
  })
})

describe('progress', () => {
  it('counts a card once the member has answered it, "I don\'t know" and skips included', () => {
    expect(answeredCount({})).toBe(0)
    const some: Answers = { ldl: 'unknown', smoking: 'no', ...phq2(2), ...body('unknown', 'unknown', 'yes') }
    expect(isAnswered('ldl', some)).toBe(true)
    expect(isAnswered('depression', some)).toBe(false)
    expect(isAnswered('obesity', some)).toBe(true)
    expect(answeredCount(some)).toBe(3)
    expect(isAnswered('depression', phq2('unknown', 'unknown', 'yes'))).toBe(true)
    expect(isAnswered('obesity', body(175))).toBe(false)
    expect(isAnswered('obesity', body(175, 70, 'no'))).toBe(true)
  })
})

describe('checksToDo', () => {
  it('turns an unknown LDL, diabetes or blood pressure into a check', () => {
    expect(checksToDo({ ldl: 'unknown', diabetes: 'green', hypertension: 'unknown', smoking: 'unknown' })).toEqual([
      { lever: 'ldl', check: 'a blood test' },
      { lever: 'hypertension', check: 'a blood-pressure check' },
    ])
  })

  it('suggests no check for a known status', () => {
    expect(checksToDo({ ldl: 'orange', diabetes: 'green', hypertension: 'green' })).toEqual([])
  })
})
