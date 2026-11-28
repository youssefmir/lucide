import { describe, expect, it } from 'vitest'
import { SCREEN_IDS, nextScreen, previousScreen } from './navigation'

describe('navigation', () => {
  it('walks the flow in order and stops at both ends', () => {
    expect(nextScreen('welcome')).toBe('watch')
    expect(nextScreen('questionnaire')).toBe('result')
    expect(nextScreen('result')).toBe('result')
    expect(nextScreen('prevention')).toBe('prevention')
    expect(previousScreen('welcome')).toBe('welcome')
    expect(previousScreen('watch')).toBe('welcome')
    expect(SCREEN_IDS.at(-1)).toBe('fall-prevention')
    expect(SCREEN_IDS).toContain('prevention')
    expect(nextScreen('fall-prevention')).toBe('fall-prevention')
  })
})
