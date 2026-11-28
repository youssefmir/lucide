import { describe, expect, it } from 'vitest'
import { acuityHeadline, acuityNote, chartTenths, formatChartTenths } from './norms'

describe('acuity against people the same age', () => {
  it('reads norms better than 10/10 as 10/10, the top of the chart', () => {
    expect(chartTenths(-0.1)).toBe(10)
    expect(chartTenths(0.3)).toBe(5)
    expect(formatChartTenths(chartTenths(0.1))).toBe('7.9/10')
  })

  it('puts a member at the top of the chart level with a norm above it', () => {
    expect(acuityHeadline(chartTenths(0), chartTenths(-0.08), chartTenths(0.02), 'person')).toBe(
      'You see as sharply as a typical person your age.',
    )
  })

  it('compares with 70 when the member reads below that too', () => {
    expect(acuityHeadline(5, 10, 8, 'person')).toBe('You see less sharply than a typical person of 70.')
    expect(acuityHeadline(9, 10, 8, 'man')).toBe('You see less sharply than a typical man your age.')
  })

  it('counts the gap in lines of the chart', () => {
    expect(acuityNote(5, 10)).toBe('3 lines below')
    expect(acuityNote(10, 7.9)).toBe('1 line above')
    expect(acuityNote(10, 10)).toBe('Same line')
  })
})
