import { describe, expect, it } from 'vitest'
import { sleepHeadline, sleepNote, stepsHeadline, stepsNote } from './norms'

describe('steps against people the same age', () => {
  it('says where the member stands, against the older age when they are below it too', () => {
    expect(stepsHeadline(9_000, 7_000, 5_000, 'man')).toBe('You walk more than a typical man your age.')
    expect(stepsHeadline(6_000, 7_000, 5_000, 'man')).toBe('You walk less than a typical man your age.')
    expect(stepsHeadline(3_400, 7_000, 5_000, 'woman')).toBe('You walk less than a typical woman of 70.')
  })

  it('rounds the gap to the hundred', () => {
    expect(stepsNote(3_372, 7_000)).toBe('3,600 fewer steps a day')
    expect(stepsNote(8_260, 7_000)).toBe('1,300 more steps a day')
    expect(stepsNote(7_030, 7_000)).toBe('About the same')
  })
})

describe('sleep against people the same age', () => {
  it('calls a gap under 10 minutes the same', () => {
    expect(sleepHeadline(400, 405, 'man')).toBe('You sleep about as long as a typical man your age.')
    expect(sleepHeadline(366, 420, 'woman')).toBe('You sleep less than a typical woman your age.')
    expect(sleepHeadline(500, 420, 'person')).toBe('You sleep more than a typical person your age.')
  })

  it('gives the gap in minutes a night', () => {
    expect(sleepNote(366, 420)).toBe('54 min less a night')
    expect(sleepNote(450, 420)).toBe('30 min more a night')
    expect(sleepNote(422, 420)).toBe('About the same')
  })
})
