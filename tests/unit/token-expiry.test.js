import { expect, it } from 'vitest'
import { tokenExpiry } from '../../src/tokenexpiry.js'

const now = Date.parse('2026-12-23T00:00:00Z')
const after = (ms) => new Date(now + ms).toISOString()
const day = 86400000

it.each([
  ['far away', 23 * day, { level: 'ok', days: 23 }],
  ['just outside the warning window', 14 * day + 1, { level: 'ok', days: 15 }],
  ['at the warning boundary', 14 * day, { level: 'soon', days: 14 }],
  ['in its last hour', 3600000, { level: 'soon', days: 1 }],
  ['at the exact expiry', 0, { level: 'expired', days: 0 }],
  ['past', -day, { level: 'expired', days: 0 }],
])('classifies a token %s', (_name, offset, expected) => {
  expect(tokenExpiry({ tokenExpiresAt: after(offset) }, now)).toEqual(expected)
})

it.each([null, undefined, '', 'not a date'])('stays silent without a known expiry (%s)', (tokenExpiresAt) => {
  expect(tokenExpiry({ tokenExpiresAt }, now)).toBeNull()
})

it('does not ask for a reconnect while a token renews itself, only once it has expired', () => {
  expect(tokenExpiry({ tokenExpiresAt: after(3 * day), tokenAutoRenews: true }, now)).toBeNull()
  expect(tokenExpiry({ tokenExpiresAt: after(-day), tokenAutoRenews: true }, now)).toEqual({ level: 'expired', days: 0 })
})
