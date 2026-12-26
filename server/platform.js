import * as facebook from './facebook.js'
import * as instagram from './instagram.js'
import * as threads from './threads.js'
import * as youtube from './youtube.js'

// The actions every platform shares; the caller never needs to know which one it is.
const others = { facebook, threads, youtube }
export const isThreads = (account) => account.platform === 'threads'
export const isFacebook = (account) => account.platform === 'facebook'
export const isYoutube = (account) => account.platform === 'youtube'
// Only Instagram accounts can send direct messages from here.
export const hasMessages = (account) => !(account.platform in others)

// Looks an action up by name; `names` holds the ones a platform calls differently.
const pick = (action, names = {}) => (account, ...args) => (hasMessages(account) ? instagram : others[account.platform])[names[account.platform] || action](account, ...args)

// All other connections always include permission to publish.
export const canPublish = (account) => !hasMessages(account) || instagram.canPublish(account)
// Facebook prepares a whole post at once, and YouTube is sent the file itself.
export const createDraft = facebook.createDraft
export const { continueUpload, startUpload } = youtube
export const createContainer = pick('createContainer')
export const containerStatus = pick('containerStatus')
export const publishContainer = pick('publishContainer')
export const mediaPermalink = pick('mediaPermalink')
export const commentOnMedia = pick('commentOnMedia', { threads: 'replyTo', facebook: 'commentOn' })
export const replyToComment = pick('replyToComment', { threads: 'replyTo', facebook: 'commentOn' })
export const hideComment = pick('hideComment', { threads: 'hideReply' })
export const mediaCaption = pick('mediaCaption', { threads: 'postText', facebook: 'postText' })
export const listMedia = pick('listMedia', { threads: 'listPosts', facebook: 'listPosts' })
