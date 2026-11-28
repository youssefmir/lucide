import { describe, expect, it } from 'vitest'
import { mobilityHeadline, mobilityNote } from './norms'

describe('mobility times against people the same age', () => {
  it('reads a lower time as better', () => {
    expect(mobilityHeadline(7.2, 8.5, 9.2, 'person')).toBe('You were quicker than a typical person your age.')
    expect(mobilityHeadline(8.6, 8.5, 9.2, 'person')).toBe('You were as quick as a typical person your age.')
    expect(mobilityHeadline(9, 8.5, 9.2, 'person')).toBe('You were slower than a typical person your age.')
    expect(mobilityHeadline(11, 8.5, 9.2, 'person')).toBe('You were slower than a typical person of 70.')
  })

  it('gives the gap to a tenth of a second', () => {
    expect(mobilityNote(9.9, 8.5)).toBe('1.4 s slower')
    expect(mobilityNote(7.2, 8.5)).toBe('1.3 s quicker')
    expect(mobilityNote(8.6, 8.5)).toBe('About the same')
  })
})
