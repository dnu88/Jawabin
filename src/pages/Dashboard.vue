<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { Icon } from '@iconify/vue'
import Page from '../components/Page.vue'
import RowSkeleton from '../components/RowSkeleton.vue'
import Answer from './dashboard/Answer.vue'
import { formatDate, formatRelative, t } from '../i18n'
import { explain } from '../platformerror'
import { finishChat, getAccounts, getQueue, getReacted, setCommentStatus } from '../api'
import { platformIcon } from '../menu'
import { showToast } from '../toast'

const state = reactive({ loading: true, failed: false, items: [], accounts: [], answered: 0, followUps: 0, next: null, account: '', open: '', busy: '' })

// Wide screens answer beside the list; phones answer inside it.
const media = window.matchMedia('(min-width: 1024px)')
const wide = ref(media.matches)
const resize = () => (wide.value = media.matches)

const shown = computed(() => state.items.filter((item) => !state.account || item.accountId == state.account))
const current = computed(() => shown.value.find((item) => item._id == state.open) || (wide.value ? shown.value[0] : undefined))
const waiting = (accountId) => state.items.filter((item) => !accountId || item.accountId == accountId).length
const title = computed(() => {
  if (state.loading || state.failed) return t('feature.menu.dashboard')
  return shown.value.length ? t('queue.title', { count: shown.value.length }) : t('queue.done')
})

async function load() {
  Object.assign(state, { loading: true, failed: false })
  try {
    const [queue, accounts] = await Promise.all([getQueue(), getAccounts()])
    Object.assign(state, { ...queue, accounts })
  } catch (error) {
    state.failed = true
    showToast(error.message, 'error')
  }
  state.loading = false
  if (!state.items.some((item) => item.kind == 'chat')) return
  // Never takes away an item the owner has opened; a failure only leaves it listed.
  const ids = await getReacted().catch(() => [])
  state.items = state.items.filter((item) => item._id == state.open || !ids.includes(item._id))
}

// Leaves the list; a wide screen goes straight on to the one below it.
function leave(item) {
  const next = shown.value[shown.value.indexOf(item) + 1]
  state.open = wide.value && next ? next._id : ''
  state.items = state.items.filter((other) => other != item)
}

async function finish(item) {
  if (state.busy) return
  state.busy = item._id
  try {
    await (item.kind == 'chat' ? finishChat(item._id, item.at) : setCommentStatus(item._id, 'ignored'))
    leave(item)
  } catch (error) {
    showToast(error.message, 'error')
  }
  state.busy = ''
}

onMounted(() => {
  media.addEventListener('change', resize)
  load()
})
onUnmounted(() => media.removeEventListener('change', resize))
</script>

<template>
  <Page :title="title" :description="state.loading || state.failed ? '' : t('queue.answered', { count: state.answered })" back="" wide>
    <div v-if="state.loading" class="panel overflow-hidden"><RowSkeleton v-for="n in 4" :key="n" /></div>

    <div v-else-if="state.failed" class="panel p-5 text-sm">
      {{ t('queue.failed') }}
      <button class="btn btn-sm ml-2" @click="load">{{ t('dashboard.retry') }}</button>
    </div>

    <section v-else-if="!state.accounts.length" class="panel p-6 flex flex-col items-start gap-3">
      <h2 class="font-semibold">{{ t('dashboard.empty.title') }}</h2>
      <p class="text-sm text-base-content/70">{{ t('dashboard.empty.message') }}</p>
      <RouterLink to="/user/account" class="btn btn-primary">{{ t('account.connect') }}</RouterLink>
    </section>

    <template v-else>
      <div v-if="state.accounts.length > 1" class="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 lg:mx-0 lg:px-0" role="group" :aria-label="t('queue.filter')">
        <button v-for="account in [null, ...state.accounts]" :key="account?._id || ''" class="btn btn-sm shrink-0" :class="{ 'btn-neutral': state.account == (account?._id || '') }" :aria-pressed="state.account == (account?._id || '')" @click="state.account = account?._id || ''">
          <Icon v-if="account" :icon="platformIcon(account.platform)" />
          {{ account ? `@${account.username}` : t('automation.all') }}
          <span class="tabular-nums opacity-70">{{ waiting(account?._id) }}</span>
        </button>
      </div>

      <div v-if="!shown.length" class="panel px-6 py-14 text-center text-sm text-base-content/70">{{ t('queue.empty') }}</div>

      <div v-else class="grid lg:grid-cols-2 gap-4 items-start">
        <ul class="panel overflow-hidden divide-y divide-base-300">
          <li v-for="item in shown" :key="item._id" class="relative p-4 flex flex-col gap-2" :class="{ 'lg:bg-base-200/70': current == item }">
            <div class="flex items-baseline justify-between gap-3">
              <!-- On a wide screen the whole row opens the item. -->
              <button class="text-left font-semibold break-all cursor-pointer lg:after:absolute lg:after:inset-0" :aria-current="current == item || undefined" @click="state.open = item._id">{{ item.person }}</button>
              <time class="shrink-0 text-xs text-base-content/70" :title="formatDate(item.at)">{{ formatRelative(item.at) }}</time>
            </div>
            <p v-if="current != item || wide" class="line-clamp-3 wrap-anywhere">{{ item.text || t('chat.attachment') }}</p>
            <p class="flex items-center gap-1.5 text-xs text-base-content/70">
              <Icon :icon="platformIcon(item.account?.platform)" class="shrink-0" />
              <span class="truncate">{{ t(`queue.${item.kind}`, { account: item.account?.username }) }}</span>
            </p>
            <p v-if="item.error" class="text-xs text-error wrap-anywhere">{{ t('comment.failed', { message: explain(item.error) }) }}</p>
            <Answer v-if="!wide && current == item" :item="item" focus @sent="leave(item)" />
            <div class="relative flex gap-2">
              <button v-if="!wide && current != item" class="btn btn-sm btn-primary" @click="state.open = item._id">{{ t('comment.reply') }}</button>
              <button class="btn btn-sm" :disabled="state.busy == item._id" @click="finish(item)">{{ t('queue.finish') }}</button>
            </div>
          </li>
        </ul>

        <section v-if="wide" class="panel sticky top-8 h-[70vh] p-5 flex flex-col gap-4" :aria-label="current.person">
          <header>
            <h2 class="font-semibold break-all">{{ current.person }}</h2>
            <p class="text-xs text-base-content/70">{{ t(`queue.${current.kind}`, { account: current.account?.username }) }}</p>
          </header>
          <Answer :key="current._id" :item="current" :focus="!!state.open" @sent="leave(current)" />
        </section>
      </div>

      <RouterLink v-if="state.followUps" :to="{ path: '/user/contact', query: { due: 1 } }" class="panel px-4 py-3 flex items-center gap-2 text-sm">
        <Icon icon="mingcute:contacts-3-line" class="shrink-0" />
        {{ t('queue.followUps', { count: state.followUps }) }}
      </RouterLink>

      <RouterLink v-if="state.next" to="/user/schedule" class="panel px-4 py-3 flex items-center gap-2 text-sm">
        <Icon icon="mingcute:calendar-time-add-line" class="shrink-0" />
        {{ t('queue.next', { time: formatDate(state.next.at), count: state.next.posts }) }}
      </RouterLink>
    </template>
  </Page>
</template>
