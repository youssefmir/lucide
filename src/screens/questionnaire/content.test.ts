import { describe, expect, it } from 'vitest'
import { CARDS, cardId, formatShare, shareSentence, statusWord } from './content'
import { QUESTIONNAIRE_LEVERS } from './rules'

const allCopy = CARDS.flatMap((card) => [
  card.why,
  card.fix ?? '',
  'question' in card ? card.question : '',
  card.kind === 'yesno' ? [card.note ?? '', card.unknownHint ?? ''] : [],
  card.kind === 'phq2' ? card.items.map((item) => item.text) : [],
]).flat()

describe('questionnaire cards', () => {
  it('has one card per questionnaire lever, in the order of the circle', () => {
    expect(CARDS.map((card) => card.lever)).toEqual([...QUESTIONNAIRE_LEVERS])
  })

  it('states each share as in the Lancet table', () => {
    expect(formatShare(4.6)).toBe('4.6 %')
    expect(formatShare(3)).toBe('3.0 %')
    expect(shareSentence('isolation', 'social isolation')).toBe(
      '4.6 % of dementia cases are linked to social isolation.',
    )
    expect(shareSentence('ldl', 'high LDL cholesterol')).toBe('6.9 % of dementia cases are linked to high LDL cholesterol.')
  })

  it('gives a fix for every lever that can turn orange, except head injuries (the helmet is the why)', () => {
    const withoutFix = CARDS.filter((card) => !card.fix).map((card) => card.lever)
    expect(withoutFix).toEqual(['tbi'])
  })

  it('turns "I don\'t know" into a check for LDL, diabetes and blood pressure', () => {
    const hinted = CARDS.filter((card) => card.kind === 'yesno' && card.unknownHint).map((card) => card.lever)
    expect(hinted).toEqual(['ldl', 'diabetes', 'hypertension'])
    expect(statusWord('unknown', 'ldl')).toBe('To check')
    expect(statusWord('unknown', 'smoking')).toBe('Unknown')
    expect(statusWord('orange', 'smoking')).toBe('Act on it')
    expect(statusWord('green', 'smoking')).toBe('Fine')
  })

  it('follows docs/COPY.md: no dashes, no personal risk, short sentences', () => {
    for (const text of allCopy) {
      expect(text).not.toMatch(/[–—]/)
      expect(text.toLowerCase()).not.toMatch(/your risk|diagnos|screen for|prevents dementia/)
      for (const sentence of text.split(/(?<=[.?!])\s+/)) expect(sentence.split(/\s+/).length).toBeLessThanOrEqual(25)
    }
  })

  it('names only Alan services listed in docs/ALAN.md', () => {
    const named = allCopy.join(' ').match(/Alan [A-Z][a-z]+|Mo\b/g) ?? []
    expect(new Set(named)).toEqual(new Set(['Alan Clinic', 'Mo']))
  })

  it('gives each card its own anchor', () => {
    expect(cardId('ldl')).toBe('lever-card-ldl')
    expect(new Set(CARDS.map((card) => cardId(card.lever))).size).toBe(CARDS.length)
  })
})
