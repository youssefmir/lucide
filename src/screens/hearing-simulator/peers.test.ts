import { describe, expect, it } from 'vitest'
import { ISO_FREQUENCIES, extendedShiftProfile, shiftProfile } from './iso7029'
import { ageRange, earsHeadline, extraLossAt4kDb, rowNote } from './peers'

describe('extended median', () => {
  it('is the ISO 7029 median up to 70', () => {
    for (const age of [18, 40, 55, 70]) {
      const iso = shiftProfile('male', age)
      extendedShiftProfile('male', age).forEach((db, i) => expect(db).toBeCloseTo(iso[i], 9))
    }
  })

  it('keeps growing past 70', () => {
    const at4k = ISO_FREQUENCIES.indexOf(4000)
    expect(extendedShiftProfile('female', 80)[at4k]).toBeGreaterThan(shiftProfile('female', 80)[at4k])
  })
})

describe('ears against people their age', () => {
  it('says how much older or younger the ears sound', () => {
    expect(earsHeadline({ label: 'Today', age: 55, ears: 59 })).toBe('Your ears are 4 years older than you.')
    expect(earsHeadline({ label: 'Today', age: 55, ears: 54 })).toBe('Your ears are 1 year younger than you.')
    expect(earsHeadline({ label: 'Today', age: 55, ears: 55 })).toBe('Your ears match your age.')
  })

  it('measures the gap at 4 kHz on the median curves', () => {
    // 0.016 × (41² − 37²) = 4.99 dB for a man: ears of 59 against men of 55.
    expect(extraLossAt4kDb('male', { label: 'Today', age: 55, ears: 59 })).toBeCloseTo(4.99, 2)
    expect(rowNote('male', { label: 'Today', age: 55, ears: 59 })).toBe('4 years older · 5 dB more loss at 4 kHz')
    expect(rowNote('male', { label: 'At 70', age: 70, ears: 66 })).toBe('4 years younger · 6 dB less loss at 4 kHz')
  })

  it('widens the gap in dB over the years, at the same gap in years', () => {
    const today = extraLossAt4kDb('male', { label: 'Today', age: 55, ears: 59 })
    const at70 = extraLossAt4kDb('male', { label: 'At 70', age: 70, ears: 74 })
    expect(at70).toBeGreaterThan(today)
  })

  it('spans whole decades, at least 40 to 80', () => {
    expect(ageRange([{ label: 'Today', age: 55, ears: 59 }])).toEqual([40, 80])
    expect(ageRange([{ label: 'Today', age: 50, ears: 31 }, { label: 'At 70', age: 70, ears: 86 }])).toEqual([30, 90])
  })
})
