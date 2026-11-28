import { describe, expect, it } from 'vitest'
import { BONE_ADVICE, FALL_ADVICE, NOTHING_TO_BOOK, SLOW_ADVICE, UNFINISHED_ADVICE, fallsDetails, fallsNextStep } from './fallsPlan'
import { HAZARD_GUIDANCE } from './hazards'

describe('the next step of the falls check', () => {
  it('sends repeated falls and a fracture to the GP first', () => {
    expect(fallsNextStep({ fallsPastYear: 'repeated', fracture: true, hazards: ['rug'] })).toEqual({ action: FALL_ADVICE, urgent: true, service: 'mo' })
    expect(fallsNextStep({ fallsPastYear: 'once', fracture: true, hazards: [] })).toEqual({ action: BONE_ADVICE, urgent: true, service: 'mo' })
  })

  it('sends an unfinished chair test, or a time slower than at 70, to a physiotherapist', () => {
    expect(fallsNextStep({ chairUnfinished: true, hazards: [] })).toMatchObject({ action: UNFINISHED_ADVICE, urgent: true, service: 'physio' })
    expect(fallsNextStep({ chairSeconds: 12.4, typicalAt70: 11.2, hazards: [] })).toMatchObject({ action: SLOW_ADVICE, urgent: false, service: 'physio' })
    expect(fallsNextStep({ chairSeconds: 10, typicalAt70: 11.2, hazards: [] }).action).toBe(NOTHING_TO_BOOK)
  })

  it('otherwise starts with the first thing to move at home', () => {
    expect(fallsNextStep({ chairSeconds: 9, typicalAt70: 11.2, hazards: ['cable', 'rug'] })).toEqual({ action: HAZARD_GUIDANCE.cable.action, urgent: false, service: null })
  })

  it('lists what the member did and said', () => {
    expect(fallsDetails({ chairSeconds: 9.26, chairCamera: true, tugSeconds: 8, fallsPastYear: 'none', hazards: ['rug'] })).toEqual([
      'Five chair rises: 9.3 seconds, counted by the camera',
      'Timed Up and Go: 8.0 seconds',
      'No fall in the past year',
      `Rug or mat: ${HAZARD_GUIDANCE.rug.action}`,
    ])
    expect(fallsDetails({ chairUnfinished: true, fracture: true, hazards: [] })).toEqual(['Five chair rises: not finished', 'A broken bone after a minor fall or bump'])
  })
})
