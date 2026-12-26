import { HttpError } from './http.js'
import { db } from './db.js'
import { subscribePage } from './facebook.js'
import { accountToken as threadsToken } from './threads.js'
import { accountToken as youtubeToken } from './youtube.js'
import { TAP_FIELD, accountProfile, applySubscription, subscriptionState, tokenInfo } from './instagram.js'

// Verifies that Meta is allowed to deliver comments and messages for this
// account, and re-applies the subscription when it is missing. Never throws:
// callers store the outcome instead of failing a page load or a cron run.
export async function checkAccount(account, { repair = true } = {}) {
  let state = null
  let profile = null
  let token = null
  let action = 'checked'
  let error = null
  try {
    // Best effort: the account type explains a silent inbox, but a read failure
    // must not stop the subscription check that actually repairs things.
    profile = await accountProfile(account).catch((failure) => {
      console.error('account profile unreadable', failure.message)
      return null
    })
    token = await tokenInfo(account).catch((failure) => {
      console.error('account token unreadable', failure.message)
      return null
    })
    state = await subscriptionState(account)
    if (!state.subscribed && repair) {
      state = await applySubscription(account)
      action = 'resubscribed'
    } else if (repair && !state.fields.includes(TAP_FIELD)) {
      // Accounts connected before DM buttons existed. Comments and messages
      // already work here, so a failure only leaves the button unavailable.
      state = await applySubscription(account).catch(() => state)
      if (state.fields.includes(TAP_FIELD)) action = 'resubscribed'
    } else if (!state.subscribed) {
      action = 'missing'
    }
  } catch (failure) {
    // HttpError messages are already redacted by server/instagram.js.
    error = failure instanceof HttpError ? failure.message : 'Instagram did not answer'
    action = 'failed'
  }
  const result = {
    accountId: account.id,
    username: account.username,
    accountType: profile?.accountType || '',
    tokenAppId: token?.appId || '',
    tokenScopes: token?.scopes || [],
    tokenValid: token ? token.valid : null,
    subscribed: Boolean(state?.subscribed),
    fields: state?.fields || [],
    action,
    error,
  }
  try {
    await db().from('account_checks').insert({
      account_id: account.id,
      account_type: result.accountType || null,
      token_app_id: result.tokenAppId || null,
      token_scopes: result.tokenScopes.length ? result.tokenScopes : null,
      token_valid: result.tokenValid,
      subscribed: result.subscribed,
      fields: result.fields,
      action: result.action,
      error: result.error,
    })
  } catch (insertError) {
    console.error('account check not recorded', insertError.message)
  }
  return result
}

// Used by the account page so a broken subscription either reports itself or is
// repaired without anyone clicking anything. Cached rows keep repeated page
// loads from calling the Graph API over and over.
export const CACHE_MS = 5 * 60000

export async function checkAccounts(accounts, { force = false } = {}) {
  if (!accounts.length) return []
  const cached = new Map()
  if (!force) {
    try {
      const cutoff = new Date(Date.now() - CACHE_MS).toISOString()
      const { data, error } = await db()
        .from('account_checks')
        .select('account_id, checked_at, subscribed, fields, action, error')
        .in('account_id', accounts.map((account) => account.id))
        .gte('checked_at', cutoff)
        .order('checked_at', { ascending: false })
      if (error) throw error
      for (const row of data || []) if (!cached.has(row.account_id)) cached.set(row.account_id, row)
    } catch (error) {
      console.error('account check cache unreadable', error.message)
    }
  }
  const results = []
  for (const account of accounts) {
    if (['threads', 'youtube'].includes(account.platform)) {
      // No webhook to verify here; asking for the token also renews it in time.
      const error = await (account.platform === 'youtube' ? youtubeToken : threadsToken)(account).then(() => null, (failure) => failure.message)
      results.push({ accountId: account.id, username: account.username, subscribed: !error, fields: ['replies'], action: error ? 'failed' : 'checked', error })
      continue
    }
    if (account.platform === 'facebook') {
      const result = await subscribePage(account).catch((failure) => ({ error: failure instanceof HttpError ? failure.message : 'Facebook did not answer' }))
      results.push({ accountId: account.id, username: account.username, subscribed: !result.error, fields: result.fields || [], action: result.error ? 'failed' : result.repaired ? 'resubscribed' : 'checked', error: result.error || null })
      continue
    }
    const row = cached.get(account.id)
    if (row) {
      results.push({ accountId: account.id, username: account.username, subscribed: row.subscribed, fields: row.fields || [], action: row.action, error: row.error, cached: true, checkedAt: row.checked_at })
      continue
    }
    results.push(await checkAccount(account))
  }
  return results
}
