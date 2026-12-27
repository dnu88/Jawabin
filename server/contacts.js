import { db, check } from './db.js'

export const STAGES = ['new', 'talking', 'interested', 'won', 'lost']

// Finds an email address or phone number inside whatever the person typed.
export function readAnswer(kind, text) {
  const value = String(text || '')
  if (kind == 'email') return value.match(/[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[a-z]{2,}/i)?.[0].toLowerCase() || ''
  const found = value.match(/\+?\d[\d\s().-]{6,20}\d/)?.[0].replace(/[^\d+]/g, '') || ''
  return /^\+?\d{8,15}$/.test(found) ? found : ''
}

export async function saveDetails(account, personId, values) {
  check(await db().from('contact_details').upsert(
    { user_id: account.user_id, account_id: account.id, person_id: personId, ...values, updated_at: new Date().toISOString() },
    { onConflict: 'account_id,person_id' },
  ))
}

// Someone who already told us is not asked twice.
export async function knows(account, personId, kind) {
  const row = check(await db().from('contact_details').select('*').eq('user_id', account.user_id).eq('account_id', account.id).eq('person_id', personId).maybeSingle())
  return Boolean(row?.[kind])
}
