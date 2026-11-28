import { describe, expect, it } from 'vitest'
import { TEST_IDS } from '../navigation'
import { QUESTION_COUNT, STEPS, isStepDone, progress } from './steps'

describe('steps', () => {
  it('lists every test once, in the order of the flow', () => {
    expect(STEPS.map((s) => s.id)).toEqual([...TEST_IDS])
  })

  it('starts with nothing done and the watch first', () => {
    expect(progress({ answers: {} })).toEqual({ done: 0, total: 4, next: 'watch' })
  })

  it('makes hearing the first step for a check-up without watch data', () => {
    expect(progress({ answers: {} }, false)).toEqual({ done: 0, total: 3, next: 'hearing-test' })
  })

  it('counts a step once its result is saved', () => {
    const results = { answers: {}, dailySteps: 3003, hearingSrt: -9 }
    expect(isStepDone('watch', results)).toBe(true)
    expect(isStepDone('hearing-test', results)).toBe(true)
    expect(isStepDone('vision', results)).toBe(false)
    expect(progress(results)).toEqual({ done: 2, total: 4, next: 'vision' })
  })

  it('needs every question answered, "I don\'t know" included', () => {
    const answers = {
      ldl: 'unknown',
      isolation: 'no',
      education: 'no',
      tbi: 'no',
      smoking: 'no',
      diabetes: 'no',
      hypertension: 'unknown',
      alcohol: 'no',
      phq2_skip: 'yes',
      body_skip: 'yes',
    } as const
    expect(Object.keys(answers)).toHaveLength(QUESTION_COUNT)
    expect(isStepDone('questionnaire', { answers })).toBe(true)
    expect(isStepDone('questionnaire', { answers: { ldl: 'yes' } })).toBe(false)
  })

  it('never counts the dinner demo', () => {
    expect(isStepDone('hearing-simulator', { answers: {} })).toBe(false)
    expect(STEPS.find((s) => s.id === 'hearing-simulator')?.counts).toBe(false)
  })
})
