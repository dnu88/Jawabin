import { db, check } from './db.js'
import { reactedByUs } from './instagram.js'

// shortcut: the 10 newest chats per visit, one Meta call each; subscribe to message_reactions if Meta ever reports the owner's own.
const LOOKUPS = 10

// The owner can answer with just an emoji reaction, which no webhook reports.
// Such chats are marked done. Never throws: an unread reaction only leaves the chat listed.
export async function withoutReacted(user, chats) {
  try {
    const recent = chats.slice(0, LOOKUPS)
    if (!recent.length) return chats
    const accounts = check(await db().from('accounts').select('*').eq('user_id', user.id).eq('platform', 'instagram')) || []
    const done = await Promise.all(recent.map(async (chat) => {
      try {
        const account = accounts.find((item) => item.id == chat.account_id)
        const [last] = check(await db().from('messages').select('platform_message_id').eq('chat_id', chat.id).eq('direction', 'in').order('created_at', { ascending: false }).limit(1))
        if (!account || !last?.platform_message_id || !(await reactedByUs(account, last.platform_message_id))) return ''
        check(await db().from('chats').update({ done_at: chat.last_inbound_at }).eq('user_id', user.id).eq('id', chat.id))
        return chat.id
      } catch (error) {
        console.warn('reaction unreadable', error.message)
        return ''
      }
    }))
    return chats.filter((chat) => !done.includes(chat.id))
  } catch (error) {
    console.warn('reactions unreadable', error.message)
    return chats
  }
}
