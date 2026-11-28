import { describe, expect, it } from 'vitest'
import { chairPosture, startChairTrial, trackChairTrial, type Landmark } from './chairPose'

describe('chair-rise camera tracking', () => {
  it('uses visible hip and knee angles to distinguish sitting from standing', () => {
    const landmarks = (points: Array<[number, number]>): Landmark[] => {
      const out: Landmark[] = []
      for (const [i, index] of [11, 23, 25, 27].entries()) {
        out[index] = { x: points[i][0], y: points[i][1], z: 0, visibility: 0.96 }
      }
      return out
    }
    const seated = landmarks([[0.25, 0.2], [0.25, 0.5], [0.48, 0.5], [0.48, 0.8]])
    const standing = landmarks([[0.4, 0.15], [0.4, 0.4], [0.4, 0.65], [0.4, 0.9]])
    expect(chairPosture(seated, seated)).toBe('seated')
    expect(chairPosture(standing, standing)).toBe('upright')
    expect(chairPosture([], standing)).toBe('unseen')
  })

  it('counts five full rises only after returning to a stable seated pose', () => {
    let trial = startChairTrial(1000)
    for (let i = 0; i < 5; i++) {
      const now = 1000 + i * 1000
      for (const [posture, elapsed] of [
        ['moving', 100], ['upright', 400], ['upright', 560], ['upright', 610],
        ['moving', 660], ['seated', 760], ['seated', 920],
      ] as const) trial = trackChairTrial(trial, posture, now + elapsed)
    }
    expect(trial.marks).toEqual([400, 1400, 2400, 3400, 4400])
    expect(trial.error).toBeUndefined()
  })

  it('rejects a long visibility gap instead of guessing repetitions', () => {
    const trial = trackChairTrial(startChairTrial(1000), 'unseen', 2001)
    expect(trial.error).toBe('framing')
    expect(trial.marks).toEqual([])
  })
})
