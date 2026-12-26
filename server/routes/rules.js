import { HttpError, json } from '../http.js'
import { db, check } from '../db.js'
import { MAX_TEXT_BYTES, textBytes } from '../chat.js'

const ruleDoc = (row) => ({
  _id: row.id, accountId: row.account_id || '', name: row.name, type: row.type, keywords: row.keywords,
  reply: row.reply, prompt: row.prompt, channel: row.channel || 'comment', isActive: row.is_active, createdAt: row.created_at,
  exactMatch: !!row.exact_match, exclude: row.exclude || [], publicReply: row.public_reply !== false,
  dmReply: row.dm_reply || '', hideComment: !!row.hide_comment, oncePerDay: !!row.once_per_day,
})

const CHANNELS = ['comment', 'chat', 'both', 'story']
const words = (list) => (Array.isArray(list) ? list : []).map((word) => String(word).trim()).filter(Boolean).slice(0, 30)

async function clean(user, body) {
  const type = ['ai', 'text'].includes(body.type) ? body.type : 'keyword'
  const channel = CHANNELS.includes(body.channel) ? body.channel : 'comment'
  const onComments = ['comment', 'both'].includes(channel)
  const values = {
    name: String(body.name || '').trim().slice(0, 80),
    type,
    channel,
    keywords: type == 'keyword' ? words(body.keywords) : [],
    exact_match: type == 'keyword' && body.exactMatch === true,
    exclude: words(body.exclude),
    // Only a comment can be handled without a public answer; a DM needs the reply itself.
    public_reply: channel != 'comment' || body.publicReply !== false,
    dm_reply: onComments ? String(body.dmReply || '').trim().slice(0, 1000) : '',
    hide_comment: onComments && body.hideComment === true,
    once_per_day: body.oncePerDay === true,
    reply: type != 'ai' ? String(body.reply || '').trim().slice(0, 1000) : '',
    prompt: type == 'ai' ? String(body.prompt || '').trim().slice(0, 4000) : '',
    is_active: body.isActive !== false,
    account_id: body.accountId || null,
  }
  if (!values.name) throw new HttpError(400, 'name is required')
  if (type == 'keyword' && !values.keywords.length) throw new HttpError(400, 'keywords are required')
  if (type != 'ai' && values.public_reply && !values.reply) throw new HttpError(400, 'reply is required')
  if (!values.public_reply && !values.dm_reply && !values.hide_comment) throw new HttpError(400, 'choose at least one action')
  // Hiding everything by accident would silence a whole account, so it needs keywords.
  if (values.hide_comment && type != 'keyword') throw new HttpError(400, 'hiding comments needs a keyword rule')
  if ([values.dm_reply, channel == 'comment' ? '' : values.reply].some((text) => textBytes(text) > MAX_TEXT_BYTES)) throw new HttpError(400, 'message is too long (1000 bytes max)')
  if (type == 'ai' && values.public_reply && !values.prompt) throw new HttpError(400, 'instructions are required')
  if (values.account_id) {
    const account = check(await db().from('accounts').select('id').eq('user_id', user.id).eq('id', values.account_id).maybeSingle())
    if (!account) throw new HttpError(400, 'account not found')
  }
  return values
}

export async function listRules(user) {
  return json(check(await db().from('rules').select('*').eq('user_id', user.id).order('created_at')).map(ruleDoc))
}

export async function createRule(user, body) {
  const row = check(await db().from('rules').insert({ ...(await clean(user, body)), user_id: user.id }).select().single())
  return json(ruleDoc(row))
}

export async function updateRule(user, body, _url, id) {
  const row = check(await db().from('rules').update(await clean(user, body)).eq('user_id', user.id).eq('id', id).select().maybeSingle())
  if (!row) throw new HttpError(404, 'rule not found')
  return json(ruleDoc(row))
}

export async function deleteRule(user, _body, _url, id) {
  check(await db().from('rules').delete().eq('user_id', user.id).eq('id', id))
  return json({ ok: true })
}
