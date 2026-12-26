import { HttpError, json, redirect } from '../http.js'
import { db, check } from '../db.js'
import { readState, signState } from '../crypto.js'
import { logActivity } from '../activity.js'
import { authorizeUrl, connect } from '../threads.js'

const callbackUrl = (url) => `${url.origin}/api/threads/callback`

export async function threadsAuthorize(user, _body, url) {
  return json({ url: authorizeUrl(callbackUrl(url), signState({ userId: user.id, platform: 'threads' })) })
}

// Threads sends the browser back here, so the user comes from the signed state.
export async function threadsCallback(url) {
  const back = (query) => redirect(`${url.origin}/user/account?${new URLSearchParams(query)}`)
  try {
    if (url.searchParams.get('error')) throw new HttpError(400, 'Threads connection was cancelled; please try again')
    const { userId, platform } = readState(url.searchParams.get('state'))
    if (!userId || platform != 'threads') throw new HttpError(400, 'invalid state')
    const code = String(url.searchParams.get('code') || '').replace(/#_$/, '')
    if (!code) throw new HttpError(400, 'missing authorization code')
    const account = await connect(code, callbackUrl(url))
    const { error } = await db().rpc('connect_threads_account', { p_user_id: userId, p_account: account })
    if (error) throw new HttpError(400, error.code === '42501' ? 'this Threads account is connected to another Sosmio user' : 'the Threads account could not be saved; please connect again')
    await logActivity(userId, null, { module: 'account', action: 'connect', target: `@${account.username}`, detail: { platform: 'Threads' } })
    return back({ connected: account.username })
  } catch (error) {
    return back({ error: error instanceof HttpError ? error.message : 'Threads connection failed; please connect again' })
  }
}
