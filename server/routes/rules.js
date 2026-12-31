import { HttpError, json } from '../http.js'
import { db, check } from '../db.js'
import { MAX_TEXT_BYTES, textBytes } from '../chat.js'

const ruleDoc = (row) => ({
  _id: row.id, accountId: row.account_id || '', name: row.name, type: row.type, keywords: row.keywords,
  reply: row.reply, prompt: row.prompt, channel: row.channel || 'comment', isActive: row.is_active, createdAt: row.created_at,
  exactMatch: !!row.exact_match, wholeWord: !!row.whole_word, exclude: row.exclude || [], publicReply: row.public_reply !== false,
  dmReply: row.dm_reply || '', hideComment: !!row.hide_comment, limitCount: row.limit_count || 1, limitHours: row.limit_hours || 0,
  mediaId: row.media_id || '', mediaLabel: row.media_label || '', delaySeconds: row.delay_seconds || 0, useCaption: !!row.use_caption,
  buttonText: row.button_text || '', linkText: row.link_text || '', linkTitle: row.link_title || '', linkUrl: row.link_url || '',
  requireFollow: !!row.require_follow, followText: row.follow_text || '',
  askFor: row.ask_for || '', askText: row.ask_text || '', askRetry: row.ask_retry || '', remindMinutes: row.remind_minutes || 0, remindText: row.remind_text || '',
})

const PERIODS = [0, 1, 6, 24, 168, 720] // hours
const CHANNELS = ['comment', 'chat', 'both', 'story', 'mention']
const words = (list) => (Array.isArray(list) ? list : []).map((word) => String(word).trim()).filter(Boolean).slice(0, 30)

// Meta's limits for a message with a button: 20 characters on it, 640 above it.
const BUTTON_TITLE = 20
const BUTTON_MESSAGE = 640
const secure = (value) => { try { return new URL(value).protocol == 'https:' } catch { return false } }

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
    whole_word: type == 'keyword' && body.wholeWord === true,
    exclude: words(body.exclude),
    // Only a comment can be handled without a public answer; a DM needs the reply itself.
    public_reply: channel != 'comment' || body.publicReply !== false,
    dm_reply: onComments ? String(body.dmReply || '').trim().slice(0, 1000) : '',
    hide_comment: onComments && body.hideComment === true,
    // Pages opened before this field existed still send oncePerDay.
    limit_hours: PERIODS.includes(body.limitHours) ? body.limitHours : body.oncePerDay === true ? 24 : 0,
    limit_count: Math.min(20, Math.max(1, Math.round(Number(body.limitCount)) || 1)),
    reply: type != 'ai' ? String(body.reply || '').trim().slice(0, 1000) : '',
    prompt: type == 'ai' ? String(body.prompt || '').trim().slice(0, 4000) : '',
    is_active: body.isActive !== false,
    account_id: body.accountId || null,
    delay_seconds: Math.min(3600, Math.max(0, Math.round(Number(body.delaySeconds)) || 0)),
    use_caption: type == 'ai' && onComments && body.useCaption === true,
    media_id: channel == 'comment' ? String(body.mediaId || '') : '',
    media_label: '',
    button_text: '', link_text: '', link_title: '', link_url: '',
    require_follow: false, follow_text: '',
    ask_for: '', ask_text: '', ask_retry: '', remind_minutes: 0, remind_text: '',
  }
  if (values.media_id) {
    if (!/^\d+$/.test(values.media_id) || !values.account_id) throw new HttpError(400, 'choose the account of the post')
    values.media_label = String(body.mediaLabel || '').trim().slice(0, 80)
  }
  if (values.dm_reply && body.linkUrl) {
    values.link_url = String(body.linkUrl).trim()
    values.link_title = String(body.linkTitle || '').trim()
    values.button_text = String(body.buttonText || '').trim()
    values.link_text = values.button_text ? String(body.linkText || '').trim() : ''
    if (body.requireFollow === true) {
      // Meta reveals the follow status only after a tap, so the button is part of the deal.
      values.require_follow = true
      values.follow_text = String(body.followText || '').trim()
      if (!values.button_text || !values.follow_text) throw new HttpError(400, 'asking for a follow needs the tap button and a message')
    }
    if (['email', 'phone'].includes(body.askFor)) {
      Object.assign(values, { ask_for: body.askFor, ask_text: String(body.askText || '').trim(), ask_retry: String(body.askRetry || '').trim() })
      if (!values.button_text || !values.ask_text) throw new HttpError(400, 'asking for contact details needs the tap button and a question')
    }
    if (Number(body.remindMinutes) > 0) {
      Object.assign(values, { remind_minutes: Math.min(1380, Math.max(10, Math.round(Number(body.remindMinutes)))), remind_text: String(body.remindText || '').trim() })
      // Until the person taps, Meta allows only the first DM.
      if (!values.button_text || !values.remind_text) throw new HttpError(400, 'a reminder needs the tap button and a message')
    }
    if (!secure(values.link_url) || values.link_url.length > 1000) throw new HttpError(400, 'the link must start with https://')
    if (!values.link_title || (values.button_text && !values.link_text)) throw new HttpError(400, 'fill in the button and the message with the link')
    if ([values.link_title, values.button_text].some((text) => text.length > BUTTON_TITLE)) throw new HttpError(400, 'button text is too long (20 characters max)')
    if ([values.dm_reply, values.link_text, values.follow_text, values.ask_text, values.ask_retry, values.remind_text].some((text) => text.length > BUTTON_MESSAGE)) throw new HttpError(400, 'a message with a button is too long (640 characters max)')
  }
  if (!values.name) throw new HttpError(400, 'name is required')
  // A story mention carries no text to look for words in.
  if (type == 'keyword' && channel == 'mention') throw new HttpError(400, 'a story mention has no text, so choose the same text or AI')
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
  const rows = check(await db().from('rules').select('*').eq('user_id', user.id).order('created_at'))
  const stats = check(await db().from('rule_link_stats').select('*').eq('user_id', user.id)) || []
  return json(rows.map((row) => {
    const links = stats.find((item) => item.rule_id == row.id)
    return { ...ruleDoc(row), linksSent: links?.sent || 0, linksOpened: links?.opened || 0 }
  }))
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
