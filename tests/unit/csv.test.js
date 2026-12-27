import { expect, it } from 'vitest'
import { toCsv } from '../../src/csv.js'

it('quotes text and defuses formulas but keeps phone numbers', () => {
  expect(toCsv([['a "b", c', '=HYPERLINK("x")', '+62812', '+1+1', null]])).toBe('"a ""b"", c","\'=HYPERLINK(""x"")","+62812","\'+1+1",""')
})
