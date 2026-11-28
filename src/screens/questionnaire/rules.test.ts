import { describe, expect, it } from 'vitest'
import type { QuestionnaireAnswers } from './rules'
import {
  answeredCount,
  bmi,
  checksToDo,
  depressionStatus,
  EMPTY_ANSWERS,
  isAnswered,
  obesityStatus,
  parseHeightCm,
  parseWeightKg,
  phq2Score,
  QUESTIONNAIRE_LEVERS,
  questionnaireStatuses,
  YES_NO_LEVERS,
  yesNoStatus,
} from './rules'

const answers = (partial: Partial<QuestionnaireAnswers>): QuestionnaireAnswers => ({ ...EMPTY_ANSWERS, ...partial })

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
  })

  it('set each of their own levers', () => {
    for (const lever of YES_NO_LEVERS) {
      const statuses = questionnaireStatuses(answers({ yesNo: { [lever]: 'yes' } }))
      expect(statuses[lever]).toBe('orange')
      const others = YES_NO_LEVERS.filter((other) => other !== lever)
      expect(others.every((other) => statuses[other] === 'unknown')).toBe(true)
    }
  })
})

describe('PHQ-2 (depression)', () => {
  it('adds the two items, 0 to 3 each', () => {
    expect(phq2Score({ interest: 1, down: 2 })).toBe(3)
    expect(phq2Score({ interest: 0, down: 0 })).toBe(0)
  })

  it('turns orange from a score of 3 (Kroenke 2003)', () => {
    expect(depressionStatus({ interest: 0, down: 0 })).toBe('green')
    expect(depressionStatus({ interest: 1, down: 1 })).toBe('green')
    expect(depressionStatus({ interest: 2, down: 1 })).toBe('orange')
    expect(depressionStatus({ interest: 3, down: 0 })).toBe('orange')
    expect(depressionStatus({ interest: 0, down: 3 })).toBe('orange')
    expect(depressionStatus({ interest: 3, down: 3 })).toBe('orange')
  })

  it('stays unknown until both items are answered, or when declined', () => {
    expect(phq2Score({ interest: 3 })).toBeNull()
    expect(depressionStatus({ down: 2 })).toBe('unknown')
    expect(depressionStatus({ interest: 2, down: 2, declined: true })).toBe('unknown')
    expect(depressionStatus({})).toBe('unknown')
  })
})

describe('BMI (obesity)', () => {
  it('is weight over height squared, to one decimal', () => {
    expect(bmi({ heightCm: 175, weightKg: 70 })).toBe(22.9)
    expect(bmi({ heightCm: 160, weightKg: 77 })).toBe(30.1)
  })

  it('turns orange from 30 (WHO definition)', () => {
    expect(obesityStatus({ heightCm: 175, weightKg: 70 })).toBe('green')
    expect(obesityStatus({ heightCm: 180, weightKg: 97 })).toBe('green') // 29.9
    expect(obesityStatus({ heightCm: 180, weightKg: 97.2 })).toBe('orange') // 30.0
    expect(obesityStatus({ heightCm: 160, weightKg: 77 })).toBe('orange')
  })

  it('stays unknown when a value is missing, implausible or declined', () => {
    expect(obesityStatus({ heightCm: 175 })).toBe('unknown')
    expect(obesityStatus({ heightCm: 17.5, weightKg: 70 })).toBe('unknown')
    expect(obesityStatus({ heightCm: 175, weightKg: 7 })).toBe('unknown')
    expect(obesityStatus({ heightCm: 175, weightKg: 70, declined: true })).toBe('unknown')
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
    const statuses = questionnaireStatuses(EMPTY_ANSWERS)
    expect(Object.keys(statuses).sort()).toEqual([...QUESTIONNAIRE_LEVERS].sort())
    expect(Object.values(statuses).every((status) => status === 'unknown')).toBe(true)
  })

  it('combines the three kinds of card', () => {
    const statuses = questionnaireStatuses({
      yesNo: { ldl: 'unknown', isolation: 'no', education: 'no', tbi: 'no', smoking: 'yes', diabetes: 'no', hypertension: 'yes', alcohol: 'no' },
      phq2: { interest: 1, down: 0 },
      body: { heightCm: 172, weightKg: 92 },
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
})

describe('progress', () => {
  it('counts a card as answered once the member has tapped, "I don\'t know" included', () => {
    expect(answeredCount(EMPTY_ANSWERS)).toBe(0)
    const some = answers({ yesNo: { ldl: 'unknown', smoking: 'no' }, phq2: { interest: 2 }, body: { declined: true } })
    expect(isAnswered('ldl', some)).toBe(true)
    expect(isAnswered('depression', some)).toBe(false)
    expect(isAnswered('obesity', some)).toBe(true)
    expect(answeredCount(some)).toBe(3)
    expect(isAnswered('depression', answers({ phq2: { declined: true } }))).toBe(true)
    expect(isAnswered('obesity', answers({ body: { heightCm: 175 } }))).toBe(false)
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
