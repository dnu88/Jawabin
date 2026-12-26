import { HttpError } from './http.js'

// Calls a Meta API on behalf of the named platform. Errors keep Meta's own text
// and code, but never a credential or a URL that could carry one.
export const metaCall = (name) => async (url, { timeout = 15000, secrets = [], ...options } = {}) => {
  let response
  try {
    response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeout) })
  } catch {
    // The original error may contain the full URL, including credentials.
    throw new HttpError(502, `${name} did not answer`)
  }
  const data = await response.json().catch(() => ({}))
  if (response.ok) return data
  const error = data.error || {}
  let message = String(error.message || data.error_message || response.status)
  for (const value of [...secrets, options.headers?.authorization?.replace(/^\w+ /, '')].filter(Boolean)) message = message.replaceAll(value, '[redacted]')
  message = message.replace(/https?:\/\/\S+/g, '[redacted URL]')
  throw new HttpError(400, `${name} error${error.code ? ` ${error.code}` : ''}: ${message}${error.code === 190 ? '; please connect again' : ''}`)
}
