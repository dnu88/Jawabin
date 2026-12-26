import { db, check } from './db.js'
import { generate, loadSettings, logUsage } from './ai.js'
import { hideComment, replyToComment, sendPrivateReply } from './instagram.js'
import { answeredToday, logAction } from './automationlog.js'
import { renderTemplate } from './template.js'

const SYSTEM = [
  'You reply to comments on a business social media account.',
  'Write one short, friendly reply in the same language as the comment.',
  'Follow the owner instructions. Never invent prices, stock or policies that the instructions do not give.',
  'Return only the reply text.',
].join(' ')

const normal = (value) => String(value || '').trim().toLowerCase()
const contains = (words, text) => (words || []).some((word) => normal(word) && text.includes(normal(word)))

// Keyword rules win; otherwise the oldest rule that answers everything (fixed
// text or AI) takes it. Exceptions are checked before anything else.
// `channel` keeps comment rules away from DMs and the other way round; a rule
// without a channel came from before the chats migration, so it means comments.
export function matchRule(rules, comment, channel = 'comment') {
  const text = normal(comment.text)
  const usable = rules.filter(
    (rule) =>
      rule.is_active &&
      (!rule.account_id || rule.account_id == comment.account_id) &&
      ((rule.channel || 'comment') == channel || (rule.channel == 'both' && channel != 'story')) &&
      !contains(rule.exclude, text),
  )
  const hit = usable.find((rule) => rule.type == 'keyword' && (rule.exact_match ? (rule.keywords || []).some((word) => normal(word) && normal(word) == text) : contains(rule.keywords, text)))
  return hit || usable.find((rule) => rule.type != 'keyword')
}

// Applies the first matching rule to a stored comment and records the outcome.
// Each action stands alone: a refused DM must not undo or block the public reply.
export async function autoReply(account, comment) {
  const rules = check(await db().from('rules').select('*').eq('user_id', account.user_id).order('created_at'))
  const rule = matchRule(rules, comment)
  if (!rule || (await answeredToday(rule, comment.from_id))) return
  const update = {}
  const errors = []
  const context = { name: comment.from_username ? `@${comment.from_username}` : '' }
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
      if (rule.type == 'ai') {
        const settings = await loadSettings(account.user_id)
        if (!settings) throw new Error('AI is not set up yet')
        const result = await generate(settings, { system: `${SYSTEM}\n\nOwner instructions:\n${rule.prompt}`, user: comment.text })
        await logUsage(account.user_id, 'content', result)
        message = result.text
      }
      if (!message) throw new Error('reply is empty')
      await replyToComment(account, comment.platform_comment_id, message)
      Object.assign(update, { status: 'resolved', reply_text: message, replied_by: rule.type == 'ai' ? 'ai' : 'rule' })
      return message
    })
  }
  if (rule.dm_reply) {
    await run('dm', 'DM: ', async () => {
      const message = renderTemplate(rule.dm_reply, context)
      await sendPrivateReply(account, comment.platform_comment_id, message)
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
