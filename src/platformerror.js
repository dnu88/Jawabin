import { t } from './i18n'

// Meta's codes: developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/error-codes
// and developers.facebook.com/docs/messenger-platform/error-codes. The rest are Sosmio's own messages.
const KNOWN = [
  [/\b(?:2207003|2207052)\b/, 'fetch'],
  [/\b(?:2207006|2207008|2207020)\b/, 'expired'],
  [/\b(?:2207001|2207027|2207032)\b/, 'busy'],
  [/\b2207053\b/, 'upload'],
  [/\b2207026\b/, 'video'],
  [/\b2207004\b/, 'imageSize'],
  [/\b2207005\b/, 'imageFormat'],
  [/\b2207009\b/, 'ratio'],
  [/\b2207010\b/, 'caption'],
  [/\b2207028\b/, 'carousel'],
  [/\b2207040\b/, 'mentions'],
  [/\b2207042\b/, 'daily'],
  [/\b2207050\b/, 'restricted'],
  [/\b2207051\b/, 'blocked'],
  [/\b(?:2534022|2018278)\b/, 'window'],
  [/\b2018108\b/, 'unreachable'],
  [/error 190\b|please connect again/i, 'reconnect'],
  [/did not confirm the result/, 'unsure'],
  [/file of this post is missing|stored video could not be read/, 'file'],
  [/missed by more than an hour|took too long/, 'late'],
  [/did not answer/, 'busy'],
]

// Turns a stored failure into something the owner can act on. The code stays
// visible for support, and an unknown message is shown unchanged.
export function explain(message) {
  return String(message || '').split(' · ').map((part) => {
    const [pattern, key] = KNOWN.find(([test]) => test.test(part)) || []
    if (!key) return part
    const label = part.match(/^(DM|Hide|Link|First comment|Rule): /)?.[0] || ''
    const [found] = part.match(pattern)
    return `${label}${t(`platformError.${key}`)}${/^\d+$/.test(found) ? ` (${found})` : ''}`
  }).join(' · ')
}
