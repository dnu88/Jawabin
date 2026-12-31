import { db, check } from './db.js'
import { writeReply } from './aireply.js'
import { sendPrivateReply } from './instagram.js'
import { hasMessages, hideComment, isFacebook, mediaCaption, replyToComment } from './platform.js'
import { enqueue } from './queue.js'
import { limitReached, logAction } from './automationlog.js'
import { stoppedDms } from './contacts.js'
import { renderTemplate } from './template.js'
import { trackedUrl } from './links.js'

const ROLE = 'You reply to comments on a business social media account. Write one short, friendly reply in the same language as the comment.'

const normal = (value) => String(value || '').trim().toLowerCase()
// Indonesian endings still count as the same word ("harga" finds "harganya"),
// and an edge that is no letter or digit, such as an emoji, needs no boundary.
const wholeWord = (word) => new RegExp(
  (/^[\p{L}\p{N}]/u.test(word) ? '(?<![\\p{L}\\p{N}])' : '') + word.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&') + (/[\p{L}\p{N}]$/u.test(word) ? '(?:nya|kah|lah|pun)*(?![\\p{L}\\p{N}])' : ''), 'u')
const contains = (words, text, whole) => (words || []).some((word) => normal(word) && (whole ? wholeWord(normal(word)).test(text) : text.includes(normal(word))))

// Rules for one post win over rules for the whole account. Within each group
// keyword rules win; otherwise the oldest rule that answers everything (fixed
// text or AI) takes it. Exceptions are checked before anything else.
// `channel` keeps comment rules away from DMs and the other way round; a rule
// without a channel came from before the chats migration, so it means comments.
export function matchRule(rules, comment, channel = 'comment') {
  const text = normal(comment.text)
  const usable = rules.filter(
    (rule) =>
      rule.is_active &&
      (!rule.account_id || rule.account_id == comment.account_id) &&
      ((rule.channel || 'comment') == channel || (rule.channel == 'both' && ['comment', 'chat'].includes(channel))) &&
      !contains(rule.exclude, text, rule.whole_word),
  )
  const keywordHit = (rule) => rule.type == 'keyword' && (rule.exact_match ? (rule.keywords || []).some((word) => normal(word) && normal(word) == text) : contains(rule.keywords, text, rule.whole_word))
  const pick = (list) => list.find(keywordHit) || list.find((rule) => rule.type != 'keyword')
  return pick(usable.filter((rule) => rule.media_id && rule.media_id == comment.media_id)) || pick(usable.filter((rule) => !rule.media_id))
}

// The DM that goes with a comment: plain text, a link button, or a button the
// person taps to receive the link (see receivePostback in server/chat.js).
async function dmButton(account, rule, comment) {
  if (rule.button_text) return { type: 'postback', title: rule.button_text, payload: `rule:${rule.id}` }
  if (rule.link_url) return { type: 'web_url', title: rule.link_title, url: await trackedUrl(account, rule, comment.from_id) }
}

// The caption only helps the AI; a failed lookup must not cost the answer.
async function captionContext(account, rule, comment) {
  if (!rule.use_caption || !comment.media_id) return ''
  const caption = await mediaCaption(account, comment.media_id).catch((error) => console.warn('caption unreadable', error.message))
  return caption ? `\n\nCaption of the post being commented on:\n${caption}` : ''
}

// Finds the rule for a stored comment and answers now, or later when it has a delay.
export async function autoReply(account, comment) {
  const rules = check(await db().from('rules').select('*').eq('user_id', account.user_id).order('created_at'))
  // A rule that promises a DM must not answer where none can be sent.
  const rule = matchRule(hasMessages(account) ? rules : rules.filter((item) => !item.dm_reply), comment)
  if (!rule) return
  if (rule.delay_seconds) return enqueue(account, rule, { comment_id: comment.id, incoming: comment.text })
  await runCommentRule(account, comment, rule)
}

// Applies a rule to a comment and records the outcome.
// Each action stands alone: a refused DM must not undo or block the public reply.
export async function runCommentRule(account, comment, rule) {
  if (await limitReached(rule, comment.from_id)) return
  const wantsDm = rule.dm_reply && !(await stoppedDms(account, comment.from_id))
  const update = {}
  const errors = []
  // Facebook gives a person's name, which is not something to put an @ before.
  const context = { name: comment.from_username ? `${isFacebook(account) ? '' : '@'}${comment.from_username}` : '' }
  async function run(action, label, work) {
    let outgoing = ''
    let failure = ''
    try {
      outgoing = (await work()) || ''
    } catch (error) {
      failure = String(error.message || error)
      errors.push(label + failure)
    }
    await logAction(account, rule, {
      channel: 'comment', action, person_id: comment.from_id || '', person_name: comment.from_username || '',
      incoming: comment.text || '', outgoing, error: failure,
    })
  }

  if (rule.public_reply !== false) {
    await run('reply', '', async () => {
      let message = renderTemplate(rule.reply, context)
      if (rule.type == 'ai') message = await writeReply(account, rule, { role: ROLE, type: 'content', text: comment.text, extra: await captionContext(account, rule, comment) })
      if (!message) throw new Error('reply is empty')
      await replyToComment(account, comment.platform_comment_id, message)
      Object.assign(update, { status: 'resolved', reply_text: message, replied_by: rule.type == 'ai' ? 'ai' : 'rule' })
      return message
    })
  }
  if (wantsDm) {
    await run('dm', 'DM: ', async () => {
      const message = renderTemplate(rule.dm_reply, context)
      await sendPrivateReply(account, comment.platform_comment_id, message, await dmButton(account, rule, comment))
      Object.assign(update, { status: 'resolved', dm_text: message, replied_by: update.replied_by || 'rule' })
      return message
    })
  }
  if (rule.hide_comment) {
    await run('hide', 'Hide: ', async () => {
      await hideComment(account, comment.platform_comment_id)
      Object.assign(update, { hidden: true, status: update.status || 'ignored' })
    })
  }
  update.error = errors.join(' · ').slice(0, 500)
  check(await db().from('comments').update(update).eq('id', comment.id))
}
