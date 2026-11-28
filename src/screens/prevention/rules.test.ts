import { describe, expect, it } from 'vitest'
import { leverStatus } from '../questionnaire/rules'
import { bmiPoints, diabetesBand, diabetesScore, HOME_PRESSURE_KEYS, pressureFollowUp, readHomePressure } from './rules'

describe('home blood pressure', () => {
  it('classifies either value independently and keeps urgent readings distinct', () => {
    expect(pressureFollowUp({ systolic: 134, diastolic: 84 })).toBe('routine')
    expect(pressureFollowUp({ systolic: 135, diastolic: 78 })).toBe('review')
    expect(pressureFollowUp({ systolic: 130, diastolic: 85 })).toBe('review')
    expect(pressureFollowUp({ systolic: 180, diastolic: 84 })).toBe('urgent')
    expect(pressureFollowUp({ systolic: 170, diastolic: 110 })).toBe('urgent')
  })

  it('adds a memory-check action without overwriting reported history', () => {
    const { systolic, diastolic } = HOME_PRESSURE_KEYS
    expect(leverStatus('hypertension', { [systolic]: 135, [diastolic]: 81, hypertension: 'no' })).toBe('orange')
    expect(leverStatus('hypertension', { [systolic]: 120, [diastolic]: 80, hypertension: 'yes' })).toBe('orange')
    expect(leverStatus('hypertension', { [systolic]: 120, [diastolic]: 80 })).toBe('unknown')
    expect(readHomePressure({ [systolic]: 85, [diastolic]: 110 })).toBeUndefined()
  })
})

describe('Assurance Maladie FINDRISC', () => {
  const complete = { age: 1, family: 3, waist: 4, activity: 2, diet: 1, medication: 2, glucose: 5, bmi: 3 }

  it('requires all eight scored answers', () => {
    expect(diabetesScore(complete)).toBe(21)
    expect(diabetesScore({ ...complete, bmi: undefined })).toBeUndefined()
    expect(diabetesScore({ ...complete, age: 5 })).toBeUndefined()
    expect(diabetesScore({ age: 0, family: 0, waist: 0, activity: 0, diet: 0, medication: 0, glucose: 0, bmi: 0 })).toBe(0)
  })

  it('matches the published boundaries', () => {
    expect([24.99, 25, 30, 30.01].map(bmiPoints)).toEqual([0, 1, 1, 3])
    expect([6, 7, 11, 12, 14, 15, 20, 21].map(diabetesBand)).toEqual([
      'Low', 'Slightly elevated', 'Slightly elevated', 'Moderate', 'Moderate', 'High', 'High', 'Very high',
    ])
  })
})
