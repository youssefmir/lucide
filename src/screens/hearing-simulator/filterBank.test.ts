import { describe, expect, it } from 'vitest'
import { BANK_LAYOUT, bandResponseDb, bankResponseDb, designBank, interpolateIso } from './filterBank'
import { ALPHA, ISO_FREQUENCIES, type Sex } from './iso7029'
import { AIDED_SHARE_RESTORED, simulatedLossDb } from './rules'

const RATES = [44100, 48000]
const SEXES: Sex[] = ['male', 'female']
/** Members' ages: the middle of each Thryve age band. */
const AGES = [25, 35, 45, 55, 65]

/** ΔH(target) − ΔH(current), written out from the ISO 7029 formula. */
function isoExtraShift(sex: Sex, current: number, target: number): number[] {
  return ALPHA[sex].map((alpha) => alpha * ((target - 18) ** 2 - (current - 18) ** 2))
}

function everyCase(run: (sex: Sex, current: number, target: number, sampleRate: number) => void) {
  for (const sampleRate of RATES)
    for (const sex of SEXES)
      for (const current of AGES)
        for (let target = current + 1; target <= 70; target++) run(sex, current, target, sampleRate)
}

describe('biquad coefficients (Web Audio spec)', () => {
  it('gives a peaking filter its full gain at its centre and none far away', () => {
    const band = { type: 'peaking' as const, frequency: 2000, Q: 1.6, gain: -18 }
    expect(bandResponseDb(band, 2000, 48000)).toBeCloseTo(-18, 6)
    expect(Math.abs(bandResponseDb(band, 50, 48000))).toBeLessThan(0.05)
  })

  it('gives a shelf half its gain at its midpoint, all of it on the far side', () => {
    const high = { type: 'highshelf' as const, frequency: 3000, Q: 1, gain: -30 }
    expect(bandResponseDb(high, 3000, 48000)).toBeCloseTo(-15, 6)
    expect(bandResponseDb(high, 23999, 48000)).toBeCloseTo(-30, 1)
    expect(Math.abs(bandResponseDb(high, 20, 48000))).toBeLessThan(0.05)
    const low = { type: 'lowshelf' as const, frequency: 125, Q: 1, gain: -8 }
    expect(bandResponseDb(low, 125, 44100)).toBeCloseTo(-4, 6)
    expect(bandResponseDb(low, 1, 44100)).toBeCloseTo(-8, 2)
  })
})

describe('the filter bank against the ISO 7029 formula', () => {
  it('has a low shelf, peaking filters from 250 Hz to 8 kHz, and a high shelf', () => {
    expect(BANK_LAYOUT[0]).toMatchObject({ type: 'lowshelf', frequency: 125 })
    expect(BANK_LAYOUT.filter((b) => b.type === 'peaking').map((b) => b.frequency)).toEqual(ISO_FREQUENCIES.slice(1))
    expect(BANK_LAYOUT.at(-1)?.type).toBe('highshelf')
  })

  it('cuts ΔH(70) − ΔH(55) for the demo member, within 0.5 dB at every ISO frequency', () => {
    for (const sampleRate of RATES) {
      const loss = isoExtraShift('male', 55, 70)
      const bank = designBank(simulatedLossDb('male', 55, 70, false), sampleRate)
      ISO_FREQUENCIES.forEach((hz, i) => {
        expect(Math.abs(bankResponseDb(bank, hz, sampleRate) + loss[i])).toBeLessThan(0.5)
      })
    }
  })

  it('stays within 0.5 dB of the formula at every ISO frequency, for every age band and target', () => {
    everyCase((sex, current, target, sampleRate) => {
      const loss = isoExtraShift(sex, current, target)
      const bank = designBank(loss, sampleRate)
      ISO_FREQUENCIES.forEach((hz, i) => {
        expect(Math.abs(bankResponseDb(bank, hz, sampleRate) + loss[i])).toBeLessThan(0.5)
      })
    })
  })

  it('follows the audiogram line between ISO frequencies, and holds the 8 kHz loss above', () => {
    everyCase((sex, current, target, sampleRate) => {
      const loss = isoExtraShift(sex, current, target)
      const bank = designBank(loss, sampleRate)
      for (let octave = Math.log2(125); octave <= Math.log2(8000); octave += 1 / 24) {
        const hz = 2 ** octave
        expect(Math.abs(bankResponseDb(bank, hz, sampleRate) + interpolateIso(loss, hz))).toBeLessThan(1.25)
      }
      for (const hz of [9000, 10000, 12000, 16000]) {
        expect(Math.abs(bankResponseDb(bank, hz, sampleRate) + loss[loss.length - 1])).toBeLessThan(1.5)
      }
    })
  })

  it('only cuts, with no boost above 6 dB anywhere in the cascade', () => {
    everyCase((sex, current, target, sampleRate) => {
      const bank = designBank(isoExtraShift(sex, current, target), sampleRate)
      bank.forEach((band) => expect(band.gain).toBeLessThan(6))
      for (let octave = 4; octave <= 14; octave += 1 / 4) {
        expect(bankResponseDb(bank, 2 ** octave, sampleRate)).toBeLessThan(0.25)
      }
    })
  })

  it('leaves the sound untouched at the current age', () => {
    const bank = designBank(simulatedLossDb('female', 55, 55, false), 48000)
    expect(bank.every((band) => band.gain === 0)).toBe(true)
  })

  it('with hearing aids, keeps only what they do not give back', () => {
    const keep = 1 - AIDED_SHARE_RESTORED
    for (const sex of SEXES) {
      const loss = isoExtraShift(sex, 55, 70).map((v) => v * keep)
      const bank = designBank(simulatedLossDb(sex, 55, 70, true), 48000)
      ISO_FREQUENCIES.forEach((hz, i) => {
        expect(Math.abs(bankResponseDb(bank, hz, 48000) + loss[i])).toBeLessThan(0.5)
      })
    }
  })
})
