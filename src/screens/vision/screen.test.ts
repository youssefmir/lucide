import { describe, expect, it } from 'vitest'
import { SCALE_KEY, savedScale, saveScale, type ScaleStorage } from './screen'

function memoryStorage(): ScaleStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

const laptop = { ratio: 2, screenWidth: 1440 }

describe('bank-card calibration (from Pulsar)', () => {
  it('has nothing saved at first', () => {
    expect(savedScale(memoryStorage(), laptop)).toBeNull()
  })

  it('keeps the scale for the same screen, as after a reload', () => {
    const storage = memoryStorage()
    saveScale(5.04, storage, laptop)
    expect(storage.data.has(SCALE_KEY)).toBe(true)
    expect(savedScale(storage, { ...laptop })).toBe(5.04)
  })

  it('asks again after a zoom or on another screen', () => {
    const storage = memoryStorage()
    saveScale(5.04, storage, laptop)
    expect(savedScale(storage, { ratio: 2.5, screenWidth: 1440 })).toBeNull()
    expect(savedScale(storage, { ratio: 2, screenWidth: 1920 })).toBeNull()
  })

  it('ignores a broken or absurd value', () => {
    const storage = memoryStorage()
    storage.setItem(SCALE_KEY, '{not json')
    expect(savedScale(storage, laptop)).toBeNull()
    storage.setItem(SCALE_KEY, JSON.stringify({ cssPxPerMm: 0.5, ...laptop }))
    expect(savedScale(storage, laptop)).toBeNull()
  })

  it('never throws when storage is blocked', () => {
    const blocked: ScaleStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(() => saveScale(5, blocked, laptop)).not.toThrow()
    expect(savedScale(blocked, laptop)).toBeNull()
    expect(() => saveScale(5, null, laptop)).not.toThrow()
    expect(savedScale(null, laptop)).toBeNull()
  })
})
