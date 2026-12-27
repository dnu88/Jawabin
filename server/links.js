import { randomBytes } from 'node:crypto'
import { db, check } from './db.js'
import { HttpError, redirect } from './http.js'

const BASE = process.env.PUBLIC_URL || 'https://sosmio.my.id'
// Previews and scanners open links too; they still get the page, but no count.
const ROBOT = /bot|crawl|spider|preview|facebookexternal|facebookcatalog|meta-external/i

export const linkAddress = (id) => `${BASE}/l/${id}`

// A personal short link for one recipient. Counting is an extra: when it cannot
// be stored, the person gets the original link.
export async function trackedUrl(account, rule, personId) {
  try {
    const id = randomBytes(9).toString('base64url')
    check(await db().from('tracked_links').insert({ id, user_id: account.user_id, account_id: account.id, rule_id: rule.id, person_id: personId || '', url: rule.link_url }))
    return linkAddress(id)
  } catch (error) {
    console.error('link not tracked', error.message)
    return rule.link_url
  }
}

// Only ever redirects to an address an owner saved in a rule, never to one from the request.
export async function openLink(request, id) {
  if (!/^[\w-]{12}$/.test(id)) throw new HttpError(404, 'link not found')
  const counts = request.method == 'GET' && !ROBOT.test(request.headers.get('user-agent') || '')
  const url = check(await db().rpc('open_tracked_link', { p_id: id, p_count: counts }))
  if (!url) throw new HttpError(404, 'link not found')
  return redirect(url)
}
