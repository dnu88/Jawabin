import { HttpError, json, redirect } from '../http.js'
import { db } from '../db.js'
import { readState, signState } from '../crypto.js'
import { logActivity } from '../activity.js'
import { authorizeUrl, connect } from '../youtube.js'

const callbackUrl = (url) => `${url.origin}/api/youtube/callback`

export async function youtubeAuthorize(user, _body, url) {
  return json({ url: authorizeUrl(callbackUrl(url), signState({ userId: user.id, platform: 'youtube' })) })
}

// Google sends the browser back here, so the user comes from the signed state.
export async function youtubeCallback(url) {
  const back = (query) => redirect(`${url.origin}/user/account?${new URLSearchParams(query)}`)
  try {
    if (url.searchParams.get('error')) throw new HttpError(400, 'YouTube connection was cancelled; please try again')
    const { userId, platform } = readState(url.searchParams.get('state'))
    if (!userId || platform != 'youtube') throw new HttpError(400, 'invalid state')
    const code = String(url.searchParams.get('code') || '')
    if (!code) throw new HttpError(400, 'missing authorization code')
    const account = await connect(code, callbackUrl(url))
    const { error } = await db().rpc('connect_youtube_channel', { p_user_id: userId, p_account: account })
    if (error) throw new HttpError(400, error.code === '42501' ? 'this YouTube channel is connected to another Sosmio user' : 'the YouTube channel could not be saved; please connect again')
    await logActivity(userId, null, { module: 'account', action: 'connect', target: `@${account.username}`, detail: { platform: 'YouTube' } })
    return back({ connected: account.username })
  } catch (error) {
    return back({ error: error instanceof HttpError ? error.message : 'YouTube connection failed; please connect again' })
  }
}
