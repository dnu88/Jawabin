<script setup>
import { onMounted, reactive, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Icon } from '@iconify/vue'
import ContactCard from '../components/ContactCard.vue'
import Page from '../components/Page.vue'
import UiPagination from '../components/UiPagination.vue'
import RowSkeleton from '../components/RowSkeleton.vue'
import { t, formatRelative, formatDate } from '../i18n'
import { getContacts } from '../api'
import { download, toCsv } from '../csv'
import { showToast } from '../toast'

// '' is everyone, 'due' the follow-ups whose time has come, anything else a stage.
const views = ['', 'due', 'new', 'talking', 'interested', 'won', 'lost']
const state = reactive({ loading: true, exporting: false, open: null, view: useRoute().query.due ? 'due' : '', search: '', data: { docs: [], page: 1, totalPages: 1 } })
let latest = 0
const filter = () => ({ search: state.search, due: state.view == 'due', stage: state.view == 'due' ? '' : state.view })

async function load() {
  const run = ++latest // a slow earlier answer must not replace a newer one
  state.loading = true
  state.data.docs = []
  try {
    const { data } = await getContacts({ page: state.data.page, limit: 20, ...filter() })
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

function pick(view) {
  state.view = view
  restart()
}

const isDue = (doc) => doc.followUpAt && new Date(doc.followUpAt) <= new Date()

// Everyone matching the current filter, not only this page.
async function exportAll() {
  state.exporting = true
  try {
    const docs = []
    for (let page = 1, pages = 1; page <= pages; page++) {
      const { data } = await getContacts({ page, limit: 100, ...filter() })
      docs.push(...data.docs)
      pages = data.totalPages
    }
    const columns = ['name', 'platform', 'account', 'stage', 'tags', 'email', 'phone', 'dmStopped', 'note', 'followUpAt', 'followUpNote', 'comments', 'lastAt']
    download('sosmio-kontak.csv', toCsv([columns, ...docs.map((doc) => columns.map((key) => (key == 'tags' ? doc.tags.join(', ') : doc[key])))]))
  } catch (error) {
    showToast(error.message, 'error')
  }
  state.exporting = false
}

onMounted(load)
watch(() => state.data.page, load)
</script>

<template>
  <Page :title="t('contact.title')" :description="t('contact.hint')" back="">
    <template #action>
      <button class="btn btn-sm" :disabled="state.exporting || !state.data.docs.length" @click="exportAll">{{ t('contact.export') }}</button>
    </template>
    <div class="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 lg:mx-0 lg:px-0" role="group" :aria-label="t('contact.stage')">
      <button v-for="view in views" :key="view" class="btn btn-sm shrink-0" :class="{ 'btn-neutral': state.view == view }" :aria-pressed="state.view == view" @click="pick(view)">{{ t(`contact.stages.${view || 'all'}`) }}</button>
    </div>
    <div class="w-full panel flex flex-col overflow-hidden">
      <form class="px-5 py-3 flex items-center gap-2" @submit.prevent="restart">
        <input v-model="state.search" type="search" class="flex-1 min-w-0 input input-sm" :placeholder="t('contact.search')" :aria-label="t('contact.search')" />
        <button type="submit" class="btn btn-sm">{{ t('contact.find') }}</button>
      </form>
      <div v-for="doc in state.data.docs" :key="doc._id" class="relative w-full flex items-start gap-3 px-5 py-3.5 border-t border-base-200">
        <span class="shrink-0 size-9 rounded-full bg-base-200 flex justify-center items-center text-sm font-semibold uppercase">{{ doc.name[0] }}</span>
        <div class="flex-1 min-w-0 flex flex-col items-start gap-0.5">
          <button class="text-left font-medium break-all cursor-pointer after:absolute after:inset-0" @click="state.open = doc">{{ doc.name }}</button>
          <span class="text-xs text-base-content/70" :title="formatDate(doc.lastAt)">{{ t('contact.comments', { count: doc.comments }) }} · {{ formatRelative(doc.lastAt) }} · @{{ doc.account }}</span>
          <span v-if="doc.email || doc.phone" class="text-xs text-base-content/70 break-all">{{ [doc.email, doc.phone].filter(Boolean).join(' · ') }}</span>
          <span v-if="doc.stage != 'new' || doc.tags.length" class="mt-1 flex flex-wrap gap-1">
            <span v-if="doc.stage != 'new'" class="badge badge-sm badge-neutral">{{ t(`contact.stages.${doc.stage}`) }}</span>
            <span v-for="tag in doc.tags" :key="tag" class="badge badge-sm">{{ tag }}</span>
          </span>
          <span v-if="doc.dmStopped" class="text-xs text-base-content/70">{{ t('contact.dmStopped') }}</span>
          <span v-if="doc.followUpAt" class="text-xs" :class="isDue(doc) ? 'text-error font-medium' : 'text-base-content/70'">{{ t('contact.followUpAt', { time: formatDate(doc.followUpAt) }) }}{{ doc.followUpNote ? `: ${doc.followUpNote}` : '' }}</span>
        </div>
        <RouterLink v-if="doc.chatId" :to="{ path: '/user/conversation', query: { chat: doc.chatId } }" class="btn btn-xs relative">{{ t('contact.chat') }}</RouterLink>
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
  <ContactCard :contact="state.open" @close="state.open = null" @saved="load" />
</template>
