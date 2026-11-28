import { describe, expect, it } from 'vitest'
import { SCREEN_IDS, TEST_IDS, nextPage, nextScreen, pageOf, pathOf, previousPage, previousScreen } from './navigation'

describe('navigation', () => {
  it('walks the flow in order and stops at both ends', () => {
    expect(nextScreen('welcome')).toBe('watch')
    expect(nextScreen('questionnaire')).toBe('result')
    expect(nextScreen('result')).toBe('result')
    expect(previousScreen('welcome')).toBe('welcome')
    expect(previousScreen('watch')).toBe('welcome')
    expect(SCREEN_IDS).toHaveLength(11)
    expect(nextScreen('rewards')).toBe('rewards')
    expect(nextScreen('profile')).toBe('profile')
    expect(nextScreen('prevention')).toBe('prevention')
  })

  it('keeps memory, hearing and vision apart: each flow ends on its own result or on the checks', () => {
    expect(nextPage('welcome')).toBe('tests')
    expect(nextPage('tests')).toBe('watch')
    expect(nextPage('watch')).toBe('questionnaire')
    expect(nextPage('questionnaire')).toBe('result')
    expect(nextPage('result')).toBe('result')
    expect(nextPage('hearing-test')).toBe('hearing-simulator')
    expect(nextPage('hearing-simulator')).toBe('tests')
    expect(nextPage('vision')).toBe('tests')
  })

  it('goes back to the list from the first test and from the result', () => {
    expect(previousPage('watch')).toBe('tests')
    expect(previousPage('questionnaire')).toBe('watch')
    expect(previousPage('hearing-simulator')).toBe('hearing-test')
    expect(previousPage('vision')).toBe('tests')
    expect(previousPage('result')).toBe('tests')
    expect(previousPage('prevention')).toBe('tests')
    expect(previousPage('fall-prevention')).toBe('tests')
    expect(previousPage('tests')).toBe('welcome')
    expect(previousPage('profile')).toBe('tests')
  })

  it('turns every page into a path and back', () => {
    for (const page of ['welcome', 'tests', 'result', 'prevention', 'fall-prevention', 'rewards', 'profile', ...TEST_IDS] as const) {
      expect(pageOf(pathOf(page))).toBe(page)
    }
    expect(pathOf('hearing-test')).toBe('/tests/hearing-test')
    expect(pageOf('/tests/')).toBe('tests')
    expect(pageOf('/tests/welcome')).toBe('welcome')
    expect(pageOf('/nowhere')).toBe('welcome')
  })
})
