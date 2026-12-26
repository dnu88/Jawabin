import * as facebook from './facebook.js'
import * as instagram from './instagram.js'
import * as threads from './threads.js'

// The actions every platform shares; the caller never needs to know which one it is.
export const isThreads = (account) => account.platform === 'threads'
export const isFacebook = (account) => account.platform === 'facebook'
// Only Instagram accounts can send direct messages from here.
export const hasMessages = (account) => !isThreads(account) && !isFacebook(account)
const pick = (onInstagram, onThreads, onFacebook) => (account, ...args) => (isThreads(account) ? onThreads : isFacebook(account) ? onFacebook : onInstagram)(account, ...args)

// Threads and Facebook connections always include permission to publish.
export const canPublish = (account) => !hasMessages(account) || instagram.canPublish(account)
// Facebook prepares a whole post at once instead of one container per file.
export const createDraft = facebook.createDraft
export const createContainer = pick((...args) => instagram.createContainer(...args), threads.createContainer)
export const containerStatus = pick((...args) => instagram.containerStatus(...args), threads.containerStatus, facebook.containerStatus)
export const publishContainer = pick((...args) => instagram.publishContainer(...args), threads.publishContainer, facebook.publishContainer)
export const mediaPermalink = pick((...args) => instagram.mediaPermalink(...args), threads.mediaPermalink, facebook.mediaPermalink)
export const commentOnMedia = pick((...args) => instagram.commentOnMedia(...args), (account, id, text) => threads.replyTo(account, id, text), facebook.commentOn)
export const replyToComment = pick((...args) => instagram.replyToComment(...args), (account, id, text) => threads.replyTo(account, id, text), facebook.commentOn)
export const hideComment = pick((...args) => instagram.hideComment(...args), threads.hideReply, facebook.hideComment)
export const mediaCaption = pick((...args) => instagram.mediaCaption(...args), threads.postText, facebook.postText)
export const listMedia = pick((...args) => instagram.listMedia(...args), async (account) => (await threads.listThreads(account, 50)).map((item) => ({ ...item, caption: item.text })), facebook.listPosts)
