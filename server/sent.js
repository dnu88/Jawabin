import { db, check } from './db.js'

// Never throws: the message is already out, and a missing note only means the
// chat is treated as answered by hand.
export async function rememberSent(result) {
  if (!result?.message_id) return result
  try {
    check(await db().from('sent_messages').insert({ mid: String(result.message_id) }))
  } catch (error) {
    console.error('sent message not remembered', error.message)
  }
  return result
}

// Meta's report can overtake our own note by a moment, so look more than once.
const WAITS = [0, 1000, 1500, 2000]
export async function sentByUs(mid) {
  for (const wait of WAITS) {
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait))
    if (check(await db().from('sent_messages').select('mid').eq('mid', mid).maybeSingle())) return true
  }
  return false
}
