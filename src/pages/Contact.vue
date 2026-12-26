<script setup>
import { onMounted, reactive, watch } from 'vue'
import { Icon } from '@iconify/vue'
import Page from '../components/Page.vue'
import UiPagination from '../components/UiPagination.vue'
import RowSkeleton from '../components/RowSkeleton.vue'
import { t, formatRelative, formatDate } from '../i18n'
import { getContacts } from '../api'
import { showToast } from '../toast'

const state = reactive({ loading: true, search: '', data: { docs: [], page: 1, totalPages: 1 } })
let latest = 0

async function load() {
  const run = ++latest // a slow earlier answer must not replace a newer one
  state.loading = true
  state.data.docs = []
  try {
    const { data } = await getContacts({ page: state.data.page, limit: 20, search: state.search })
    if (run == latest) Object.assign(state.data, data)
  } catch (error) {
    if (run == latest) showToast(error.message, 'error')
  }
  if (run == latest) state.loading = false
}

function restart() {
  if (state.data.page != 1) state.data.page = 1
  else load()
}

onMounted(load)
watch(() => state.data.page, load)
</script>

<template>
  <Page :title="t('contact.title')" :description="t('contact.hint')" back="">
    <div class="w-full bg-base-100 rounded-md flex flex-col overflow-hidden">
      <form class="px-5 py-3 flex items-center gap-2" @submit.prevent="restart">
        <input v-model="state.search" type="search" class="flex-1 min-w-0 input input-sm" :placeholder="t('contact.search')" :aria-label="t('contact.search')" />
        <button type="submit" class="btn btn-sm">{{ t('contact.find') }}</button>
      </form>
      <div v-for="doc in state.data.docs" :key="doc._id" class="w-full flex items-center gap-3 px-5 py-3.5 border-t border-base-200">
        <span class="shrink-0 size-9 rounded-full bg-base-200 flex justify-center items-center text-sm font-semibold uppercase">{{ doc.name[0] }}</span>
        <div class="flex-1 min-w-0 flex flex-col gap-0.5">
          <span class="text-sm font-medium break-all">{{ doc.name }}</span>
          <span class="text-xs text-base-content/60" :title="formatDate(doc.lastAt)">{{ t('contact.comments', { count: doc.comments }) }} · {{ formatRelative(doc.lastAt) }} · @{{ doc.account }}</span>
        </div>
        <RouterLink v-if="doc.chatId" to="/user/conversation" class="btn btn-xs">{{ t('contact.chat') }}</RouterLink>
      </div>
      <template v-if="state.loading"><RowSkeleton v-for="n in 6" :key="n" /></template>
      <div v-if="!state.loading && !state.data.docs.length" class="w-full flex flex-col justify-center items-center gap-2 px-5 py-16 border-t border-base-200 text-center">
        <Icon icon="mingcute:contacts-3-line" class="text-2xl" />
        <div class="text-sm font-medium">{{ t('contact.empty') }}</div>
      </div>
      <div v-if="state.data.totalPages > 1" class="w-full flex justify-end p-4 border-t border-base-200">
        <UiPagination v-model="state.data.page" :total="state.data.totalPages" />
      </div>
    </div>
  </Page>
</template>
