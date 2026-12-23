const DAY = 86400000
export const EXPIRY_WARNING_DAYS = 14

// Legacy tokens renew themselves on use, so only an actual expiry needs the user.
// Unified Login tokens never renew: reconnecting is the only way to extend them.
export function tokenExpiry(account, now = Date.now()) {
  const expires = account.tokenExpiresAt ? new Date(account.tokenExpiresAt).getTime() : NaN
  if (!Number.isFinite(expires)) return null
  const left = expires - now
  if (left <= 0) return { level: 'expired', days: 0 }
  if (account.tokenAutoRenews) return null
  const days = Math.ceil(left / DAY)
  return { level: days <= EXPIRY_WARNING_DAYS ? 'soon' : 'ok', days }
}
