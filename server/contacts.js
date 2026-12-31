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

// People stop automatic DMs by sending one of these words on its own, and get
// them back the same way. Answers the owner types are not affected.
const STOP = ['stop', 'berhenti', 'unsubscribe']
const START = ['start', 'mulai']
export async function noteDmChoice(account, personId, text) {
  const word = String(text || '').toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
  if (STOP.includes(word)) await saveDetails(account, personId, { dm_stopped_at: new Date().toISOString() })
  if (START.includes(word)) check(await db().from('contact_details').update({ dm_stopped_at: null }).eq('user_id', account.user_id).eq('account_id', account.id).eq('person_id', personId))
}
export const stoppedDms = async (account, personId) => Boolean(personId) && knows(account, personId, 'dm_stopped_at')
