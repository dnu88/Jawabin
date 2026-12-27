<script setup>
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue'
import { Icon } from '@iconify/vue'
import Page from '../components/Page.vue'
import UiModal from '../components/UiModal.vue'
import { t, formatDayLong, formatTime, toLocal } from '../i18n'
import { getAccounts, getInstagramAuthorizeUrl, getPosts, getRules, removePost, savePost, uploadPostFile } from '../api'
import { authEnabled } from '../auth'
import { MAX_STORY_BYTES, prepareFile } from '../media'
import { showToast } from '../toast'
import { confirm } from '../confirm'

const EDITABLE = ['draft', 'scheduled', 'preparing', 'ready', 'failed']
const state = reactive({ loading: true, connecting: false, tab: 'upcoming', docs: [], accounts: [], rules: [] })
const form = reactive({ open: false, id: '', loading: false, uploading: 0, progress: 0, error: '', kind: 'post', accountIds: [], caption: '', firstComment: '', ruleId: '', publishAt: '', media: [] })

const allowed = (account) => !authEnabled || account?.canPublish
const selected = computed(() => state.accounts.filter((account) => form.accountIds.includes(account._id)))
const isThreads = computed(() => selected.value.some((account) => account.platform == 'threads'))
const isFacebook = computed(() => selected.value.some((account) => account.platform == 'facebook'))
const isYoutube = computed(() => selected.value.some((account) => account.platform == 'youtube'))
const isInstagram = computed(() => selected.value.some((account) => !['threads', 'facebook', 'youtube'].includes(account.platform)))
const blocked = computed(() => selected.value.filter((account) => !allowed(account)))
const platformLabel = (account) => ({ threads: ' · Threads', facebook: ' · Facebook', youtube: ' · YouTube' })[account?.platform] || ''
const commentRules = computed(() => state.rules.filter((rule) => (rule.channel || 'comment') == 'comment'))
const hashtags = computed(() => (form.caption.match(/#[\p{L}\p{N}_]+/gu) || []).length)
// Instagram's feed takes 4:5 to 1.91:1; other shapes are refused only at publishing time.
const oddShape = computed(() => isInstagram.value && form.kind == 'post' && form.media.some((item) => item.ratio && (item.ratio < 0.79 || item.ratio > 1.92)))
const username = (id) => state.accounts.find((account) => account._id == id)?.username || ''

const days = computed(() => {
  const published = state.tab == 'published'
  const docs = state.docs.filter((doc) => (doc.status == 'published') == published)
  docs.sort((a, b) => (published ? -1 : 1) * (new Date(a.publishAt) - new Date(b.publishAt)))
  const groups = []
  for (const doc of docs) {
    const day = formatDayLong(doc.publishAt)
    if (groups.at(-1)?.day != day) groups.push({ day, docs: [] })
    groups.at(-1).docs.push(doc)
  }
  return groups
})

function nextHour() {
  const d = new Date(Date.now() + 3600000)
  d.setMinutes(0, 0, 0)
  if (d < Date.now() + 15 * 60000) d.setHours(d.getHours() + 1)
  return d
}

async function load(quiet = false) {
  if (!quiet) state.loading = true
  try {
    const [docs, accounts, rules] = await Promise.all([getPosts(), getAccounts(), getRules()])
    Object.assign(state, { docs, accounts, rules })
  } catch (error) {
    if (!quiet) showToast(error.message, 'error')
  }
  state.loading = false
}

function openForm(post = null) {
  const account = state.accounts.find(allowed) || state.accounts[0]
  Object.assign(form, {
    open: true, id: post?._id || '', loading: false, uploading: 0, error: '', kind: post?.kind || 'post', accountIds: [post?.accountId || account?._id].filter(Boolean),
    caption: post?.caption || '', mentions: (post?.mentions || []).join(', '), firstComment: post?.firstComment || '', ruleId: post?.ruleId || '',
    publishAt: toLocal(post?.publishAt || nextHour()), media: (post?.media || []).map((item) => ({ ...item })),
  })
}

const mentions = computed(() => (form.mentions || '').split(/[\s,]+/).map((name) => name.replace(/^@/, '')).filter(Boolean))

async function addFiles(event) {
  const files = [...event.target.files]
  event.target.value = ''
  form.error = ''
  for (const file of files) {
    if (form.media.length >= (form.kind == 'story' ? 1 : 10)) {
      form.error = t(form.kind == 'story' ? 'schedule.form.oneFile' : 'schedule.form.tenFiles')
      break
    }
    form.uploading++
    form.progress = 0
    try {
      const { blob, type, contentType, ratio } = await prepareFile(file)
      const path = await uploadPostFile(blob, contentType, (percent) => { form.progress = percent })
      form.media.push({ path, type, ratio, size: blob.size, url: URL.createObjectURL(blob) })
    } catch (error) {
      form.error = ['video', 'size', 'image'].includes(error.message) ? t(`schedule.form.bad.${error.message}`) : error.message
    }
    form.uploading--
  }
}
function move(index, by) {
  const [item] = form.media.splice(index, 1)
  form.media.splice(index + by, 0, item)
}

async function submit(draft = false) {
  if (form.loading || form.uploading) return
  const when = new Date(form.publishAt)
  form.error = !selected.value.length ? t('schedule.form.needAccount')
    : Number.isNaN(when.getTime()) ? t('schedule.form.needTime')
    : draft ? ''
    : isThreads.value && form.kind == 'story' ? t('threads.noStory')
    : isThreads.value && form.caption.trim().length > 500 ? t('threads.tooLong')
    : isFacebook.value && form.kind == 'story' ? t('facebook.noStory')
    : isFacebook.value && form.media.length > 1 && form.media.some((item) => item.type == 'video') ? t('facebook.mixed')
    : isYoutube.value && form.kind == 'story' ? t('youtube.noStory')
    : isYoutube.value && (form.media.length != 1 || form.media[0].type != 'video') ? t('youtube.oneVideo')
    : isYoutube.value && !form.caption.trim() ? t('youtube.needTitle')
    : isYoutube.value && [...form.caption.trim().split('\n')[0].trim()].length > 100 ? t('youtube.longTitle')
    : isYoutube.value && /[<>]/.test(form.caption) ? t('youtube.brackets')
    : isInstagram.value && !form.media.length ? t('schedule.form.needFile')
    : !form.media.length && !form.caption.trim() ? t('threads.empty')
    : when < Date.now() ? t('schedule.form.past')
    : form.kind == 'story' && (mentions.value.length > 5 || mentions.value.some((name) => !/^[a-z0-9._]{1,30}$/i.test(name))) ? t('schedule.form.badMention')
    : form.kind == 'story' && form.media.length > 1 ? t('schedule.form.oneFile')
    : form.kind == 'story' && form.media.some((item) => item.size > MAX_STORY_BYTES) ? t('schedule.form.storySize')
    : hashtags.value > 30 ? t('schedule.form.hashtags') : ''
  if (form.error) return
  form.loading = true
  try {
    await savePost(form.id, {
      kind: form.kind, ...(form.id ? { accountId: form.accountIds[0] } : { accountIds: selected.value.map((account) => account._id) }), caption: form.caption, mentions: form.kind == 'story' ? mentions.value : [], firstComment: form.firstComment, ruleId: form.ruleId,
      media: form.media.map(({ path, type, url }) => (authEnabled ? { path } : { path, type, url })), publishAt: when.toISOString(), draft,
    })
    showToast(t(draft ? 'schedule.toast.draft' : selected.value.length > 1 ? 'schedule.toast.many' : 'schedule.toast.saved', { count: selected.value.length }), 'success')
    form.open = false
    state.tab = 'upcoming'
    load(true)
  } catch (error) {
    form.error = error.message
  }
  form.loading = false
}

function remove(post) {
  confirm({
    title: t('schedule.alert.title'),
    message: t(post.status == 'published' ? 'schedule.alert.published' : 'schedule.alert.message'),
    onConfirm: async () => {
      try {
        await removePost(post._id)
        load(true)
      } catch (error) {
        showToast(error.message, 'error')
      }
    },
  })
}

async function allowPublishing() {
  state.connecting = true
  try {
    window.location.href = await getInstagramAuthorizeUrl({ publish: true })
  } catch (error) {
    showToast(error.message, 'error')
    state.connecting = false
  }
}

// Shows the status moving along without a reload, only while something is under way.
const timer = setInterval(() => {
  const soon = state.docs.some((doc) => ['scheduled', 'preparing', 'ready', 'publishing'].includes(doc.status) && new Date(doc.publishAt) < Date.now() + 11 * 60000)
  if (authEnabled && soon && !form.open && !document.hidden) load(true)
}, 20000)
onBeforeUnmount(() => clearInterval(timer))
onMounted(load)
</script>

<template>
  <Page :title="t('schedule.title')" :description="t('schedule.hint')" back="">
    <template #action>
      <button class="btn btn-primary btn-sm" :disabled="state.loading" @click="openForm()">
        <Icon icon="mingcute:add-line" />
        <span class="sm:inline hidden">{{ t('schedule.create') }}</span>
      </button>
    </template>

    <div class="w-full panel flex flex-col overflow-hidden">
      <div v-if="!state.loading && state.accounts.some((account) => !allowed(account))" class="px-5 py-3 flex flex-wrap items-center gap-3 text-sm border-b border-base-200" role="status">
        <span class="flex-1 min-w-52">{{ t('schedule.permission') }}</span>
        <button class="btn btn-sm" :disabled="state.connecting" @click="allowPublishing">{{ t('schedule.allow') }}</button>
      </div>
      <div class="px-5 py-3 flex items-center gap-1.5" role="tablist">
        <button v-for="tab in ['upcoming', 'published']" :key="tab" role="tab" :aria-selected="state.tab == tab" class="btn btn-xs" :class="{ 'btn-neutral': state.tab == tab }" @click="state.tab = tab">
          {{ t(`schedule.tab.${tab}`) }}
        </button>
      </div>

      <section v-for="group in days" :key="group.day" class="border-t border-base-200">
        <h2 class="px-5 pt-3 text-xs font-medium text-base-content/70">{{ group.day }}</h2>
        <div v-for="post in group.docs" :key="post._id" class="flex items-start gap-3 px-5 py-3">
          <span class="relative shrink-0 size-14 rounded-lg bg-base-200 overflow-hidden flex items-center justify-center">
            <img v-if="post.media[0]?.url && post.media[0].type == 'image'" :src="post.media[0].url" alt="" class="size-full object-cover" />
            <video v-else-if="post.media[0]?.url" :src="post.media[0].url" muted playsinline preload="metadata" class="size-full object-cover" />
            <Icon v-else icon="mingcute:pic-2-line" class="text-xl" />
            <span v-if="post.media.length > 1" class="absolute right-0.5 bottom-0.5 px-1 rounded bg-black/70 text-white text-[10px]">{{ post.media.length }}</span>
          </span>
          <div class="flex-1 min-w-0 flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-1.5 text-xs text-base-content/70">
              <span class="text-sm font-medium text-base-content">{{ formatTime(post.publishAt) }}</span>
              <span class="px-1.5 py-px text-[11px] font-medium rounded-[0.35rem]" :class="post.status == 'failed' ? 'bg-error/15 text-error' : 'bg-base-200'">{{ t(`schedule.status.${post.status}`) }}</span>
              <span>{{ t(`schedule.kind.${post.kind}`) }} · @{{ username(post.accountId) }}{{ platformLabel(state.accounts.find((account) => account._id == post.accountId)) }}</span>
            </div>
            <p class="text-sm line-clamp-2 whitespace-pre-line wrap-anywhere">{{ post.caption || t('schedule.noCaption') }}</p>
            <p v-if="post.error" class="text-xs text-error wrap-anywhere">{{ post.error }}</p>
            <a v-if="post.permalink" :href="post.permalink" target="_blank" rel="noopener" class="link text-xs">{{ t('threads.view') }}</a>
          </div>
          <div class="shrink-0 flex items-center gap-1">
            <button v-if="EDITABLE.includes(post.status)" class="btn btn-sm btn-square btn-ghost" :aria-label="t('schedule.edit')" :title="t('schedule.edit')" @click="openForm(post)"><Icon icon="mingcute:edit-2-line" /></button>
            <button v-if="post.status != 'publishing'" class="btn btn-sm btn-square btn-ghost text-error" :aria-label="t('schedule.remove')" :title="t('schedule.remove')" @click="remove(post)"><Icon icon="mingcute:delete-2-line" /></button>
          </div>
        </div>
      </section>

      <div v-if="state.loading" class="w-full flex justify-center py-12 border-t border-base-200"><span class="loading loading-sm" /></div>
      <div v-else-if="!days.length" class="w-full flex flex-col items-center gap-2 px-5 py-16 border-t border-base-200 text-center">
        <Icon icon="mingcute:calendar-time-add-line" class="text-2xl" />
        <div class="text-sm font-medium">{{ t(`schedule.empty.${state.tab}`) }}</div>
      </div>
    </div>
  </Page>

  <UiModal v-model="form.open" :title="t(form.id ? 'schedule.edit' : 'schedule.create')">
    <form class="w-full flex flex-col gap-4" @submit.prevent="submit()">
      <div class="flex flex-col gap-1">
        <label for="post-kind" class="text-xs text-base-content/70">{{ t('schedule.form.kind') }}</label>
        <select id="post-kind" v-model="form.kind" class="w-full select">
          <option value="post">{{ t('schedule.kind.post') }}</option>
          <option value="story">{{ t('schedule.kind.story') }}</option>
        </select>
      </div>
      <fieldset class="min-w-0 flex flex-col gap-1">
        <legend class="mb-1 text-xs text-base-content/70">{{ t(form.id ? 'schedule.form.account' : 'schedule.form.accounts') }}</legend>
        <label v-for="account in state.accounts" :key="account._id" class="flex items-center gap-3 py-1.5 text-sm cursor-pointer">
          <input v-if="form.id" type="radio" name="post-account" class="radio radio-sm" :checked="form.accountIds[0] == account._id" @change="form.accountIds = [account._id]" />
          <input v-else v-model="form.accountIds" type="checkbox" class="checkbox checkbox-sm" :value="account._id" />
          <span class="min-w-0 truncate">@{{ account.username }}{{ platformLabel(account) || ' · Instagram' }}</span>
        </label>
        <p v-if="!form.id && selected.length > 1" class="text-xs text-base-content/70">{{ t('schedule.form.each') }}</p>
      </fieldset>
      <p v-if="isThreads" class="text-xs text-base-content/70">{{ t('threads.hint') }}</p>
      <p v-if="isFacebook" class="text-xs text-base-content/70">{{ t('facebook.hint') }}</p>
      <p v-if="isYoutube" class="text-xs text-base-content/70">{{ t('youtube.hint') }}</p>
      <p v-if="blocked.length" class="text-xs text-warning">{{ t('schedule.form.draftOnly', { accounts: blocked.map((account) => `@${account.username}`).join(', ') }) }}</p>
      <div class="flex flex-col gap-2">
        <span class="text-xs text-base-content/70">{{ t('schedule.form.files') }}</span>
        <div class="flex flex-wrap gap-2">
          <div v-for="(item, index) in form.media" :key="item.path" class="relative size-20 rounded-lg overflow-hidden bg-base-200">
            <img v-if="item.type == 'image'" :src="item.url" alt="" class="size-full object-cover" />
            <video v-else :src="item.url" muted playsinline preload="metadata" class="size-full object-cover" />
            <div class="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 text-white">
              <button type="button" class="p-1 disabled:opacity-30" :disabled="!index" :aria-label="t('schedule.form.earlier')" @click="move(index, -1)"><Icon icon="mingcute:left-line" /></button>
              <button type="button" class="p-1" :aria-label="t('schedule.form.removeFile')" @click="form.media.splice(index, 1)"><Icon icon="mingcute:close-line" /></button>
              <button type="button" class="p-1 disabled:opacity-30" :disabled="index == form.media.length - 1" :aria-label="t('schedule.form.later')" @click="move(index, 1)"><Icon icon="mingcute:right-line" /></button>
            </div>
          </div>
          <label class="size-20 rounded-lg border border-dashed border-base-300 flex items-center justify-center cursor-pointer" :title="t('schedule.form.addFile')">
            <span v-if="form.uploading" class="flex flex-col items-center gap-1 text-xs"><span class="loading loading-sm" />{{ form.progress ? `${form.progress}%` : '' }}</span>
            <Icon v-else icon="mingcute:add-line" class="text-xl" />
            <input id="post-files" type="file" class="sr-only" accept="image/*,video/mp4,video/quicktime" multiple :aria-label="t('schedule.form.addFile')" :disabled="!!form.uploading" @change="addFiles" />
          </label>
        </div>
        <p class="text-xs text-base-content/70">{{ t(`schedule.form.filesHint.${form.kind}`) }}</p>
        <p v-if="oddShape" class="text-xs text-warning">{{ t('schedule.form.shape') }}</p>
      </div>
      <template v-if="form.kind == 'post'">
        <div class="flex flex-col gap-1">
          <label for="post-caption" class="text-xs text-base-content/70">{{ t('schedule.form.caption') }}</label>
          <textarea id="post-caption" v-model="form.caption" rows="5" maxlength="2200" class="w-full textarea" />
          <p class="text-xs text-base-content/70">{{ t('schedule.form.count', { length: form.caption.length, hashtags }) }}</p>
        </div>
        <div class="flex flex-col gap-1">
          <label for="post-comment" class="text-xs text-base-content/70">{{ t('schedule.form.firstComment') }}</label>
          <textarea id="post-comment" v-model="form.firstComment" rows="2" maxlength="1000" class="w-full textarea" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="post-rule" class="text-xs text-base-content/70">{{ t('schedule.form.rule') }}</label>
          <select id="post-rule" v-model="form.ruleId" class="w-full select">
            <option value="">{{ t('schedule.form.noRule') }}</option>
            <option v-for="rule in commentRules" :key="rule._id" :value="rule._id">{{ rule.name }}</option>
          </select>
          <p class="text-xs text-base-content/70">{{ t('schedule.form.ruleHint') }}</p>
        </div>
      </template>
      <div v-if="form.kind == 'story'" class="flex flex-col gap-1">
        <label for="post-mentions" class="text-xs text-base-content/70">{{ t('schedule.form.mentions') }}</label>
        <input id="post-mentions" v-model="form.mentions" type="text" maxlength="200" class="w-full input" placeholder="@username" />
        <p class="text-xs text-base-content/70">{{ t('schedule.form.mentionsHint') }}</p>
      </div>
      <div class="flex flex-col gap-1">
        <label for="post-time" class="text-xs text-base-content/70">{{ t('schedule.form.time') }}</label>
        <input id="post-time" v-model="form.publishAt" type="datetime-local" class="w-full input" />
      </div>
      <span v-if="form.error" class="text-xs text-error" role="alert">{{ form.error }}</span>
      <div class="w-full flex items-center gap-3">
        <button type="button" class="btn flex-1" :disabled="form.loading || !!form.uploading" @click="submit(true)">{{ t('schedule.form.draft') }}</button>
        <button type="submit" class="btn btn-primary flex-1" :disabled="form.loading || !!form.uploading || !!blocked.length">
          <span v-if="form.loading" class="loading loading-xs" />
          {{ t('schedule.form.save') }}
        </button>
      </div>
    </form>
  </UiModal>
</template>
