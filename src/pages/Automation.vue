<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import Bubble from '../components/Bubble.vue'
import Page from '../components/Page.vue'
import UiModal from '../components/UiModal.vue'
import Knowledge from './automation/Knowledge.vue'
import Starters from './automation/Starters.vue'
import { t, formatDate } from '../i18n'
import { getRules, saveRule, removeRule, getAccounts, getAccountPosts } from '../api'
import { showToast } from '../toast'
import { confirm } from '../confirm'

// Fields copied one to one between a rule and the form.
function flowFields(rule = {}) {
  return {
    mediaId: rule.mediaId || '', mediaLabel: rule.mediaLabel || '', delaySeconds: rule.delaySeconds || 0, useCaption: !!rule.useCaption,
    buttonText: rule.buttonText || '', linkText: rule.linkText || '', linkTitle: rule.linkTitle || '', linkUrl: rule.linkUrl || '',
    requireFollow: !!rule.requireFollow, followText: rule.followText || '',
    askFor: rule.askFor || '', askText: rule.askText || '', askRetry: rule.askRetry || '', remindMinutes: rule.remindMinutes || 0, remindText: rule.remindText || '',
    limitHours: rule.limitHours || 0, limitCount: rule.limitCount || 1,
  }
}
const view = ref('rules')
const facts = ref(null)
const state = reactive({ loading: true, docs: [], accounts: [] })
const form = reactive({ open: false, id: '', loading: false, error: '', name: '', type: 'keyword', channel: 'comment', keywords: '', reply: '', prompt: '', accountId: '', isActive: true, match: 'word', exclude: '', publicReply: true, dmReply: '', hideComment: false, ...flowFields() })
const delays = [0, 10, 30, 60, 300, 900, 1800, 3600]
const reminders = [0, 30, 60, 180, 360, 720, 1380]
const duration = (minutes) => (minutes < 60 ? t('automation.form.minutes', { n: minutes }) : t('automation.form.hours', { n: minutes / 60 }))
const posts = reactive({ loading: false, failed: false, docs: [] })
const onComments = computed(() => ['comment', 'both'].includes(form.channel))
const split = (text) => text.split(',').map((word) => word.trim()).filter(Boolean)

const accountName = (id) => {
  const account = state.accounts.find((item) => item._id == id)
  return account ? `@${account.username}` : t('automation.all')
}
const values = (rule) => ({ name: rule.name, type: rule.type, channel: rule.channel || 'comment', keywords: rule.keywords, reply: rule.reply, prompt: rule.prompt, accountId: rule.accountId, isActive: rule.isActive, exactMatch: rule.exactMatch, wholeWord: rule.wholeWord, exclude: rule.exclude, publicReply: rule.publicReply, dmReply: rule.dmReply, hideComment: rule.hideComment, ...flowFields(rule) })

async function load() {
  state.loading = true
  try {
    const [rules, accounts] = await Promise.all([getRules(), getAccounts()])
    Object.assign(state, { docs: rules, accounts })
  } catch (error) {
    showToast(error.message, 'error')
  }
  state.loading = false
}

function openForm(rule = null) {
  Object.assign(form, {
    open: true, id: rule?._id || '', loading: false, error: '',
    name: rule?.name || '', type: rule?.type || 'keyword', channel: rule?.channel || 'comment', keywords: (rule?.keywords || []).join(', '),
    reply: rule?.reply || '', prompt: rule?.prompt || '', accountId: rule?.accountId || '', isActive: rule?.isActive ?? true,
    match: !rule || rule.wholeWord ? 'word' : rule.exactMatch ? 'exact' : 'contains', exclude: (rule?.exclude || []).join(', '), publicReply: rule?.publicReply ?? true,
    dmReply: rule?.dmReply || '', hideComment: !!rule?.hideComment, ...flowFields(rule || {}),
  })
}

async function submit() {
  if (form.loading) return
  const keywords = split(form.keywords)
  const publicReply = form.channel != 'comment' || form.publicReply
  const hideComment = onComments.value && form.type == 'keyword' && form.hideComment
  const dmReply = onComments.value ? form.dmReply.trim() : ''
  const answer = form.type == 'ai' ? form.prompt.trim() : form.reply.trim()
  const filled = form.name.trim() && (form.type != 'keyword' || keywords.length) && (publicReply ? answer : dmReply || hideComment)
  const flow = flowFields(form)
  if (form.channel != 'comment' || !form.accountId) Object.assign(flow, { mediaId: '', mediaLabel: '' })
  if (flow.mediaId) flow.mediaLabel = posts.docs.find((post) => post._id == flow.mediaId)?.caption || flow.mediaLabel
  if (!dmReply || !flow.linkUrl.trim()) Object.assign(flow, { buttonText: '', linkText: '', linkTitle: '', linkUrl: '' })
  if (!flow.linkUrl || !flow.buttonText.trim()) Object.assign(flow, { requireFollow: false, askFor: '', remindMinutes: 0 })
  if (!flow.askFor) Object.assign(flow, { askText: '', askRetry: '' })
  if (!flow.remindMinutes) flow.remindText = ''
  if (!flow.requireFollow) flow.followText = ''
  const linked = !flow.linkUrl || (flow.linkTitle.trim() && (!flow.buttonText.trim() || flow.linkText.trim()) && (!flow.requireFollow || flow.followText.trim()) && (!flow.askFor || flow.askText.trim()) && (!flow.remindMinutes || flow.remindText.trim()))
  form.error = !filled ? t('automation.form.required') : linked ? '' : t('automation.form.linkRequired')
  if (form.error) return
  form.loading = true
  try {
    await saveRule(form.id, { name: form.name.trim(), type: form.type, channel: form.channel, keywords, reply: form.reply.trim(), prompt: form.prompt.trim(), accountId: form.accountId, isActive: form.isActive, exactMatch: form.match == 'exact', wholeWord: form.match == 'word', exclude: split(form.exclude), publicReply, dmReply, hideComment, ...flow })
    showToast(t('automation.toast.saved'), 'success')
    form.open = false
    load()
  } catch (error) {
    form.error = error.message
  }
  form.loading = false
}

async function toggle(rule) {
  try {
    await saveRule(rule._id, { ...values(rule), isActive: !rule.isActive })
    rule.isActive = !rule.isActive
  } catch (error) {
    showToast(error.message, 'error')
  }
}

function remove(rule) {
  confirm({
    title: t('automation.alert.title'),
    message: t('automation.alert.message', { name: rule.name }),
    onConfirm: async () => {
      try {
        await removeRule(rule._id)
        showToast(t('automation.toast.removed'), 'success')
        load()
      } catch (error) {
        showToast(error.message, 'error')
      }
    },
  })
}

// A story mention has no text to search for keywords.
watch(() => form.channel, (channel) => {
  if (channel == 'mention' && form.type == 'keyword') form.type = 'text'
})

// Posts belong to one account, so they load when the form shows that account.
watch(() => form.open && form.channel == 'comment' && form.accountId, async (accountId) => {
  Object.assign(posts, { docs: [], failed: false, loading: !!accountId })
  if (!accountId) return
  try {
    const docs = await getAccountPosts(accountId)
    if (accountId == form.accountId) posts.docs = docs
  } catch {
    posts.failed = true
  }
  posts.loading = false
})
const postLabel = (post) => `${post.createdAt ? `${formatDate(post.createdAt)} · ` : ''}${post.caption || post.type}`

onMounted(load)
</script>

<template>
  <Page :title="t('automation.title')" :description="t('automation.hint')" back="">
    <template v-if="view != 'starters'" #action>
      <button class="btn btn-primary btn-sm" @click="view == 'rules' ? openForm() : facts.openForm()">
        <Icon icon="mingcute:add-line" />
        <span class="sm:inline hidden">{{ t(view == 'rules' ? 'automation.create' : 'knowledge.add') }}</span>
      </button>
    </template>

    <div role="tablist" class="flex gap-1">
      <button v-for="key in ['rules', 'starters', 'facts']" :key="key" role="tab" :aria-selected="view == key" class="btn btn-sm" :class="{ 'btn-neutral': view == key }" @click="view = key">{{ t(`knowledge.tab.${key}`) }}</button>
    </div>

    <Knowledge v-if="view == 'facts'" ref="facts" :accounts="state.accounts" />
    <Starters v-else-if="view == 'starters'" :accounts="state.accounts" />
    <template v-else>
      <p class="text-sm text-base-content/70">{{ t('automation.order') }}</p>

      <article v-for="rule in state.docs" :key="rule._id" class="panel p-4 flex flex-col gap-3">
        <header class="flex items-center gap-1">
          <h2 class="flex-1 min-w-0 font-semibold wrap-anywhere">{{ rule.name }}</h2>
          <button class="btn btn-sm btn-square btn-ghost" :aria-label="t('automation.edit')" :title="t('automation.edit')" @click="openForm(rule)">
            <Icon icon="mingcute:edit-2-line" />
          </button>
          <button class="btn btn-sm btn-square btn-ghost text-error" :aria-label="t('automation.remove')" :title="t('automation.remove')" @click="remove(rule)">
            <Icon icon="mingcute:delete-2-line" />
          </button>
          <input type="checkbox" class="toggle toggle-sm checked:text-primary ml-1" :checked="rule.isActive" :aria-label="t('automation.active')" @change="toggle(rule)" />
        </header>
        <div class="flex flex-col gap-2" :class="{ 'opacity-50': !rule.isActive }">
          <Bubble>{{ rule.channel == 'mention' ? t('automation.mentioned') : rule.type == 'keyword' ? rule.keywords.join(', ') : t('automation.anything') }}</Bubble>
          <Bubble v-if="rule.publicReply !== false" mine>{{ rule.type == 'ai' ? t('automation.byAi', { prompt: rule.prompt }) : rule.reply }}</Bubble>
          <Bubble v-if="rule.dmReply" mine>{{ t('automation.sendsDm', { text: rule.dmReply }) }}</Bubble>
          <Bubble v-if="rule.askFor" mine>{{ rule.askText }}</Bubble>
          <Bubble v-if="rule.linkUrl" mine>{{ rule.buttonText ? `[${rule.buttonText}] → ` : '' }}[{{ rule.linkTitle }}] {{ rule.linkUrl }}</Bubble>
        </div>
        <ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
          <li>{{ t(`automation.channel.${rule.channel || 'comment'}`) }}, {{ accountName(rule.accountId) }}</li>
          <li v-if="rule.mediaId" class="wrap-anywhere">{{ t('automation.onPost', { post: rule.mediaLabel || rule.mediaId }) }}</li>
          <li v-if="rule.requireFollow">{{ t('automation.followFirst') }}</li>
          <li v-if="rule.remindMinutes">{{ t('automation.reminds', { time: duration(rule.remindMinutes) }) }}</li>
          <li v-if="rule.limitHours">{{ t('automation.limited', { count: rule.limitCount, period: t(`automation.form.period.${rule.limitHours}`).toLowerCase() }) }}</li>
          <li v-if="rule.hideComment">{{ t('automation.hides') }}</li>
          <li v-if="rule.linksSent" class="font-medium text-base-content">{{ t('automation.opened', { opened: rule.linksOpened, sent: rule.linksSent }) }}</li>
        </ul>
      </article>

      <div v-if="state.loading && !state.docs.length" class="flex justify-center py-12"><span class="loading loading-sm" /></div>
      <div v-if="!state.loading && !state.docs.length" class="panel flex flex-col items-center gap-2 px-5 py-14 text-center">
        <h2 class="font-semibold">{{ t('automation.empty.title') }}</h2>
        <p class="max-w-sm text-sm text-base-content/70">{{ t('automation.empty.message') }}</p>
      </div>
    </template>
  </Page>

  <UiModal v-model="form.open" :title="t(form.id ? 'automation.form.edit' : 'automation.form.create')">
    <form class="w-full flex flex-col gap-4" @submit.prevent="submit">
      <div class="flex flex-col gap-1">
        <label for="rule-name" class="text-xs text-base-content/70">{{ t('automation.form.name') }}</label>
        <input id="rule-name" v-model="form.name" type="text" maxlength="80" class="w-full input" :placeholder="t('automation.form.namePlaceholder')" />
      </div>
      <div class="flex flex-col gap-1">
        <label for="rule-channel" class="text-xs text-base-content/70">{{ t('automation.form.channel') }}</label>
        <select id="rule-channel" v-model="form.channel" class="w-full select">
          <option value="comment">{{ t('automation.channel.comment') }}</option>
          <option value="chat">{{ t('automation.channel.chat') }}</option>
          <option value="both">{{ t('automation.channel.both') }}</option>
          <option value="story">{{ t('automation.channel.story') }}</option>
          <option value="mention">{{ t('automation.channel.mention') }}</option>
        </select>
        <p class="text-xs text-base-content/70">{{ t('automation.form.channelHint') }}</p>
      </div>
      <div class="w-full grid grid-cols-2 gap-3">
        <div class="min-w-0 flex flex-col gap-1">
          <label for="rule-type" class="text-xs text-base-content/70">{{ t('automation.form.kind') }}</label>
          <select id="rule-type" v-model="form.type" class="w-full select">
            <option v-if="form.channel != 'mention'" value="keyword">{{ t('automation.type.keyword') }}</option>
            <option value="text">{{ t('automation.type.text') }}</option>
            <option value="ai">{{ t('automation.type.ai') }}</option>
          </select>
        </div>
        <div class="min-w-0 flex flex-col gap-1">
          <label for="rule-account" class="text-xs text-base-content/70">{{ t('automation.form.account') }}</label>
          <select id="rule-account" v-model="form.accountId" class="w-full select" @change="form.mediaId = ''">
            <option value="">{{ t('automation.all') }}</option>
            <option v-for="account in state.accounts" :key="account._id" :value="account._id">@{{ account.username }}</option>
          </select>
        </div>
      </div>
      <div v-if="form.channel == 'comment'" class="flex flex-col gap-1">
        <label for="rule-post" class="text-xs text-base-content/70">{{ t('automation.form.post') }}</label>
        <select id="rule-post" v-model="form.mediaId" class="w-full select" :disabled="!form.accountId || posts.loading">
          <option value="">{{ t('automation.form.allPosts') }}</option>
          <option v-if="form.mediaId && !posts.docs.some((post) => post._id == form.mediaId)" :value="form.mediaId">{{ form.mediaLabel || form.mediaId }}</option>
          <option v-for="post in posts.docs" :key="post._id" :value="post._id">{{ postLabel(post) }}</option>
        </select>
        <p class="text-xs" :class="posts.failed ? 'text-error' : 'text-base-content/70'">{{ t(posts.failed ? 'automation.form.postFailed' : 'automation.form.postHint') }}</p>
      </div>
      <template v-if="form.type == 'keyword'">
        <div class="flex flex-col gap-1">
          <label for="rule-keywords" class="text-xs text-base-content/70">{{ t('automation.form.keywords') }}</label>
          <input id="rule-keywords" v-model="form.keywords" type="text" class="w-full input" placeholder="harga, price, berapa" />
          <p class="text-xs text-base-content/70">{{ t('automation.form.keywordsHint') }}</p>
        </div>
        <div class="flex flex-col gap-1">
          <label for="rule-match" class="text-xs text-base-content/70">{{ t('automation.form.match') }}</label>
          <select id="rule-match" v-model="form.match" class="w-full select">
            <option v-for="key in ['word', 'contains', 'exact']" :key="key" :value="key">{{ t(`automation.form.matches.${key}`) }}</option>
          </select>
          <p class="text-xs text-base-content/70">{{ t(`automation.form.matchHint.${form.match}`) }}</p>
        </div>
      </template>
      <div v-if="form.channel != 'mention'" class="flex flex-col gap-1">
        <label for="rule-exclude" class="text-xs text-base-content/70">{{ t('automation.form.exclude') }}</label>
        <input id="rule-exclude" v-model="form.exclude" type="text" class="w-full input" />
        <p class="text-xs text-base-content/70">{{ t('automation.form.excludeHint') }}</p>
      </div>
      <label v-if="form.channel == 'comment'" class="flex items-center justify-between gap-3 text-sm cursor-pointer">
        {{ t('automation.form.publicReply') }}
        <input v-model="form.publicReply" type="checkbox" class="toggle toggle-sm" />
      </label>
      <template v-if="form.channel != 'comment' || form.publicReply">
        <div v-if="form.type != 'ai'" class="flex flex-col gap-1">
          <label for="rule-reply" class="text-xs text-base-content/70">{{ t('automation.form.reply') }}</label>
          <textarea id="rule-reply" v-model="form.reply" rows="3" maxlength="1000" class="w-full textarea" />
          <p class="text-xs text-base-content/70">{{ t('automation.form.templateHint', { name: '{name}', variation: '{Hai|Halo}' }) }}</p>
        </div>
        <div v-else class="flex flex-col gap-1">
          <label for="rule-prompt" class="text-xs text-base-content/70">{{ t('automation.form.prompt') }}</label>
          <textarea id="rule-prompt" v-model="form.prompt" rows="5" maxlength="4000" class="w-full textarea" />
          <p class="text-xs text-base-content/70">{{ t('automation.form.promptHint') }}</p>
          <label v-if="onComments" class="mt-2 flex items-center justify-between gap-3 text-sm cursor-pointer">
            {{ t('automation.form.caption') }}
            <input v-model="form.useCaption" type="checkbox" class="toggle toggle-sm" />
          </label>
        </div>
      </template>
      <div v-if="onComments" class="flex flex-col gap-1">
        <label for="rule-dm" class="text-xs text-base-content/70">{{ t('automation.form.dm') }}</label>
        <textarea id="rule-dm" v-model="form.dmReply" rows="2" maxlength="1000" class="w-full textarea" />
        <p class="text-xs text-base-content/70">{{ t('automation.form.dmHint') }}</p>
      </div>
      <div v-if="onComments && form.dmReply.trim()" class="flex flex-col gap-3 p-3 border border-base-300 rounded-xl">
        <div class="flex flex-col gap-1">
          <label for="rule-link" class="text-xs text-base-content/70">{{ t('automation.form.linkUrl') }}</label>
          <input id="rule-link" v-model="form.linkUrl" type="text" maxlength="1000" class="w-full input" placeholder="https://" />
        </div>
        <template v-if="form.linkUrl.trim()">
        <div class="flex flex-col gap-1">
          <label for="rule-link-title" class="text-xs text-base-content/70">{{ t('automation.form.linkTitle') }}</label>
          <input id="rule-link-title" v-model="form.linkTitle" type="text" maxlength="20" class="w-full input" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="rule-button" class="text-xs text-base-content/70">{{ t('automation.form.button') }}</label>
          <input id="rule-button" v-model="form.buttonText" type="text" maxlength="20" class="w-full input" />
        </div>
        <p class="text-xs text-base-content/70">{{ t('automation.form.buttonHint') }}</p>
        <div v-if="form.buttonText.trim()" class="flex flex-col gap-1">
          <label for="rule-link-text" class="text-xs text-base-content/70">{{ t('automation.form.linkText') }}</label>
          <textarea id="rule-link-text" v-model="form.linkText" rows="2" maxlength="640" class="w-full textarea" />
        </div>
        <template v-if="form.buttonText.trim()">
          <label class="flex items-center justify-between gap-3 text-sm cursor-pointer">
            {{ t('automation.form.follow') }}
            <input id="rule-follow" v-model="form.requireFollow" type="checkbox" class="toggle toggle-sm" />
          </label>
          <div v-if="form.requireFollow" class="flex flex-col gap-1">
            <label for="rule-follow-text" class="text-xs text-base-content/70">{{ t('automation.form.followText') }}</label>
            <textarea id="rule-follow-text" v-model="form.followText" rows="2" maxlength="640" class="w-full textarea" />
            <p class="text-xs text-base-content/70">{{ t('automation.form.followHint') }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label for="rule-ask" class="text-xs text-base-content/70">{{ t('automation.form.ask') }}</label>
            <select id="rule-ask" v-model="form.askFor" class="w-full select">
              <option value="">{{ t('automation.form.askNothing') }}</option>
              <option value="email">{{ t('contact.email') }}</option>
              <option value="phone">{{ t('contact.phone') }}</option>
            </select>
          </div>
          <template v-if="form.askFor">
            <div class="flex flex-col gap-1">
              <label for="rule-ask-text" class="text-xs text-base-content/70">{{ t('automation.form.askText') }}</label>
              <textarea id="rule-ask-text" v-model="form.askText" rows="2" maxlength="640" class="w-full textarea" />
              <p class="text-xs text-base-content/70">{{ t('automation.form.askHint') }}</p>
            </div>
            <div class="flex flex-col gap-1">
              <label for="rule-ask-retry" class="text-xs text-base-content/70">{{ t('automation.form.askRetry') }}</label>
              <input id="rule-ask-retry" v-model="form.askRetry" type="text" maxlength="640" class="w-full input" />
            </div>
          </template>
          <div class="flex flex-col gap-1">
            <label for="rule-remind" class="text-xs text-base-content/70">{{ t('automation.form.remind') }}</label>
            <select id="rule-remind" v-model.number="form.remindMinutes" class="w-full select">
              <option v-for="minutes in reminders" :key="minutes" :value="minutes">{{ minutes ? t('automation.form.remindAfter', { time: duration(minutes) }) : t('automation.form.remindNever') }}</option>
            </select>
          </div>
          <div v-if="form.remindMinutes" class="flex flex-col gap-1">
            <label for="rule-remind-text" class="text-xs text-base-content/70">{{ t('automation.form.remindText') }}</label>
            <textarea id="rule-remind-text" v-model="form.remindText" rows="2" maxlength="640" class="w-full textarea" />
            <p class="text-xs text-base-content/70">{{ t('automation.form.remindHint') }}</p>
          </div>
        </template>
        </template>
      </div>
      <label v-if="onComments && form.type == 'keyword'" class="flex items-center justify-between gap-3 text-sm cursor-pointer">
        {{ t('automation.form.hide') }}
        <input v-model="form.hideComment" type="checkbox" class="toggle toggle-sm" />
      </label>
      <div class="flex flex-col gap-1">
        <label for="rule-delay" class="text-xs text-base-content/70">{{ t('automation.form.delay') }}</label>
        <select id="rule-delay" v-model.number="form.delaySeconds" class="w-full select">
          <option v-for="seconds in delays" :key="seconds" :value="seconds">{{ seconds ? seconds < 60 ? t('automation.form.seconds', { n: seconds }) : t('automation.form.minutes', { n: seconds / 60 }) : t('automation.form.now') }}</option>
        </select>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="min-w-0 flex flex-col gap-1" :class="{ 'col-span-2': !form.limitHours }">
          <label for="rule-limit" class="text-xs text-base-content/70">{{ t('automation.form.limit') }}</label>
          <select id="rule-limit" v-model.number="form.limitHours" class="w-full select">
            <option v-for="hours in [0, 1, 6, 24, 168, 720]" :key="hours" :value="hours">{{ t(`automation.form.period.${hours}`) }}</option>
          </select>
        </div>
        <div v-if="form.limitHours" class="min-w-0 flex flex-col gap-1">
          <label for="rule-limit-count" class="text-xs text-base-content/70">{{ t('automation.form.limitCount') }}</label>
          <input id="rule-limit-count" v-model.number="form.limitCount" type="number" min="1" max="20" class="w-full input" />
        </div>
      </div>
      <label class="flex items-center justify-between gap-3 text-sm cursor-pointer">
        {{ t('automation.active') }}
        <input v-model="form.isActive" type="checkbox" class="toggle toggle-sm" />
      </label>
      <span v-if="form.error" class="text-xs text-error" role="alert">{{ form.error }}</span>
      <div class="w-full flex items-center gap-3">
        <button type="button" class="btn flex-1" :disabled="form.loading" @click="form.open = false">{{ t('automation.form.cancel') }}</button>
        <button type="submit" class="btn btn-primary flex-1" :disabled="form.loading">
          <span v-if="form.loading" class="loading loading-xs" />
          {{ t('automation.form.save') }}
        </button>
      </div>
    </form>
  </UiModal>
</template>
