import * as instagram from './instagram.js'
import * as threads from './threads.js'

// The actions every platform shares; the caller never needs to know which one it is.
export const isThreads = (account) => account.platform === 'threads'
const pick = (onInstagram, onThreads) => (account, ...args) => (isThreads(account) ? onThreads : onInstagram)(account, ...args)

// Threads connections always include permission to publish.
export const canPublish = (account) => isThreads(account) || instagram.canPublish(account)
export const createContainer = pick((...args) => instagram.createContainer(...args), threads.createContainer)
export const containerStatus = pick((...args) => instagram.containerStatus(...args), threads.containerStatus)
export const publishContainer = pick((...args) => instagram.publishContainer(...args), threads.publishContainer)
export const mediaPermalink = pick((...args) => instagram.mediaPermalink(...args), threads.mediaPermalink)
export const commentOnMedia = pick((...args) => instagram.commentOnMedia(...args), (account, id, text) => threads.replyTo(account, id, text))
export const replyToComment = pick((...args) => instagram.replyToComment(...args), (account, id, text) => threads.replyTo(account, id, text))
export const hideComment = pick((...args) => instagram.hideComment(...args), threads.hideReply)
export const mediaCaption = pick((...args) => instagram.mediaCaption(...args), threads.postText)
export const listMedia = pick((...args) => instagram.listMedia(...args), async (account) => (await threads.listThreads(account, 50)).map((item) => ({ ...item, caption: item.text })))
