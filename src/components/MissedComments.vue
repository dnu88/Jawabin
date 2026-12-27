<script setup>
import { computed, reactive, watch } from 'vue'
import Bubble from './Bubble.vue'
import UiModal from './UiModal.vue'
import { answerMissed, getAccountPosts, getAccounts, getMissed } from '../api'
import { showToast } from '../toast'
import { formatDate, t } from '../i18n'

const open = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['started'])
const state = reactive({ accounts: [], accountId: '', posts: [], postId: '', result: null, busy: false, error: '' })
const usable = computed(() => state.accounts.filter((account) => account.platform == 'instagram'))

// Runs one step and shows its failure inside the dialog.
async function attempt(work) {
  Object.assign(state, { busy: true, error: '' })
  try {
    await work()
  } catch (error) {
    state.error = error.message
  }
  state.busy = false
}

watch(open, (shown) => {
  if (!shown) return
  Object.assign(state, { accountId: '', posts: [], postId: '', result: null })
  attempt(async () => {
    state.accounts = await getAccounts()
    state.accountId = usable.value[0]?._id || ''
  })
})
watch(() => state.accountId, (id) => {
  Object.assign(state, { posts: [], postId: '', result: null })
  if (id) attempt(async () => {
    const posts = await getAccountPosts(id)
    if (id == state.accountId) state.posts = posts
  })
})
watch(() => state.postId, () => (state.result = null))

const look = () => attempt(async () => (state.result = await getMissed(state.accountId, state.postId)))
const start = () => attempt(async () => {
  const { queued, minutes } = await answerMissed(state.accountId, state.postId)
  showToast(t('missed.started', { count: queued, minutes }), 'success')
  open.value = false
  emit('started')
})
</script>

<template>
  <UiModal v-model="open" :title="t('missed.title')">
    <div class="flex flex-col gap-4">
      <p class="text-sm text-base-content/70">{{ t('missed.hint') }}</p>
      <div class="flex flex-col gap-1">
        <label for="missed-account" class="text-xs text-base-content/70">{{ t('automation.form.account') }}</label>
        <select id="missed-account" v-model="state.accountId" class="w-full select" :disabled="state.busy">
          <option v-for="account in usable" :key="account._id" :value="account._id">@{{ account.username }}</option>
        </select>
      </div>
      <div class="flex flex-col gap-1">
        <label for="missed-post" class="text-xs text-base-content/70">{{ t('automation.form.post') }}</label>
        <select id="missed-post" v-model="state.postId" class="w-full select" :disabled="state.busy || !state.posts.length">
          <option value="" disabled>{{ t('missed.pick') }}</option>
          <option v-for="post in state.posts" :key="post._id" :value="post._id">{{ post.createdAt ? `${formatDate(post.createdAt)} · ` : '' }}{{ post.caption || post.type }}</option>
        </select>
      </div>
      <template v-if="state.result">
        <p class="text-sm" role="status">{{ t('missed.found', { found: state.result.found, count: state.result.items.length }) }}</p>
        <ul v-if="state.result.items.length" class="max-h-56 overflow-y-auto flex flex-col gap-3">
          <li v-for="(item, index) in state.result.items" :key="index" class="flex flex-col gap-1">
            <span class="text-xs text-base-content/70 break-all">@{{ item.person }} → {{ item.rule }}</span>
            <Bubble>{{ item.text }}</Bubble>
          </li>
        </ul>
      </template>
      <span v-if="state.error" class="text-xs text-error" role="alert">{{ state.error }}</span>
      <button v-if="state.result?.items.length" class="btn btn-primary" :disabled="state.busy" @click="start">{{ t('missed.start', { count: state.result.items.length }) }}</button>
      <button v-else class="btn btn-primary" :disabled="state.busy || !state.postId" @click="look"><span v-if="state.busy" class="loading loading-xs" />{{ t('missed.look') }}</button>
    </div>
  </UiModal>
</template>
