import { HttpError, json, redirect } from '../http.js'
import { db } from '../db.js'
import { readState, signState } from '../crypto.js'
import { logActivity } from '../activity.js'
import { authorizeUrl, connect, subscribeApp, subscribePage } from '../facebook.js'

const callbackUrl = (url) => `${url.origin}/api/facebook/callback`

export async function facebookAuthorize(user, _body, url) {
  return json({ url: authorizeUrl(callbackUrl(url), signState({ userId: user.id, platform: 'facebook' })) })
}

// Facebook sends the browser back here, so the user comes from the signed state.
export async function facebookCallback(url) {
  const back = (query) => redirect(`${url.origin}/user/account?${new URLSearchParams(query)}`)
  try {
    if (url.searchParams.get('error')) throw new HttpError(400, 'Facebook connection was cancelled; please try again')
    const { userId, platform } = readState(url.searchParams.get('state'))
    if (!userId || platform != 'facebook') throw new HttpError(400, 'invalid state')
    const code = String(url.searchParams.get('code') || '').replace(/#_=?_?$/, '')
    if (!code) throw new HttpError(400, 'missing authorization code')
    const pages = await connect(code, callbackUrl(url))
    const { error } = await db().rpc('connect_facebook_pages', { p_user_id: userId, p_pages: pages })
    if (error) throw new HttpError(400, error.code === '42501' ? 'this Facebook Page is connected to another Sosmio user' : 'the Facebook Page could not be saved; please connect again')
    for (const page of pages) await logActivity(userId, null, { module: 'account', action: 'connect', target: page.username, detail: { platform: 'Facebook' } })
    // Saved first: posting works even when Meta refuses the comment subscription.
    try {
      await subscribeApp(`${url.origin}/api/webhook/meta`)
      for (const page of pages) await subscribePage(page)
    } catch (failure) {
      throw new HttpError(400, `the Page is connected, but comments cannot be received yet: ${failure.message}`)
    }
    return back({ connected: pages.map((page) => page.username).join(', ') })
  } catch (error) {
    return back({ error: error instanceof HttpError ? error.message : 'Facebook connection failed; please connect again' })
  }
}
