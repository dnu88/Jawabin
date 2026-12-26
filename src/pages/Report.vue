<script setup>
import { onMounted, reactive, watch } from 'vue'
import { Icon } from '@iconify/vue'
import Page from '../components/Page.vue'
import UiPagination from '../components/UiPagination.vue'
import RowSkeleton from '../components/RowSkeleton.vue'
import { t, formatRelative, formatDate } from '../i18n'
import { getReports } from '../api'
import { showToast } from '../toast'

const state = reactive({ loading: true, status: '', data: { docs: [], page: 1, totalPages: 1 } })
let latest = 0

async function load() {
  const run = ++latest // a slow earlier answer must not replace a newer one
  state.loading = true
  state.data.docs = []
  try {
    const { data } = await getReports({ page: state.data.page, limit: 20, status: state.status })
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

const filters = ['', 'success', 'failed']
function pick(status) {
  state.status = status
  restart()
}

onMounted(load)
watch(() => state.data.page, load)
</script>

<template>
  <Page :title="t('report.title')" :description="t('report.hint')" back="">
    <div class="w-full bg-base-100 rounded-md flex flex-col overflow-hidden">
      <div class="px-5 py-3 flex flex-wrap items-center gap-1.5" role="tablist">
        <button v-for="status in filters" :key="status" role="tab" :aria-selected="state.status == status" class="btn btn-xs" :class="{ 'btn-primary': state.status == status }" @click="pick(status)">
          {{ t(`report.filter.${status || 'all'}`) }}
        </button>
      </div>
      <div v-for="doc in state.data.docs" :key="doc._id" class="w-full flex flex-col gap-1.5 px-5 py-3.5 border-t border-base-200">
        <div class="flex flex-wrap items-center gap-1.5 text-xs text-base-content/60">
          <span class="text-sm font-medium text-base-content">{{ t(`report.action.${doc.action}`) }}</span>
          <span class="px-1.5 py-px text-[11px] font-medium rounded-bubble [--bubble-r:0.35rem]" :class="doc.status == 'failed' ? 'bg-error/15 text-error' : 'bg-base-200'">{{ t(`report.filter.${doc.status}`) }}</span>
          <span>{{ t(`report.channel.${doc.channel}`) }}</span>
          <span :title="formatDate(doc.createdAt)">· {{ formatRelative(doc.createdAt) }}</span>
          <span v-if="doc.account">· @{{ doc.account.username }}</span>
        </div>
        <p class="text-sm wrap-anywhere"><span class="font-medium">{{ doc.person }}</span>: {{ doc.incoming }}</p>
        <p v-if="doc.outgoing" class="px-3 py-2 bg-base-200/60 rounded-bubble [--bubble-r:0.625rem] text-sm whitespace-pre-wrap wrap-anywhere">{{ doc.outgoing }}</p>
        <p v-if="doc.error" class="text-xs text-error wrap-anywhere">{{ doc.error }}</p>
        <p v-if="doc.rule" class="text-xs text-base-content/60">{{ t('report.rule', { name: doc.rule }) }}</p>
      </div>
      <template v-if="state.loading"><RowSkeleton v-for="n in 6" :key="n" /></template>
      <div v-if="!state.loading && !state.data.docs.length" class="w-full flex flex-col justify-center items-center gap-2 px-5 py-16 border-t border-base-200 text-center">
        <Icon icon="mingcute:list-check-3-line" class="text-2xl" />
        <div class="text-sm font-medium">{{ t('report.empty') }}</div>
      </div>
      <div v-if="state.data.totalPages > 1" class="w-full flex justify-end p-4 border-t border-base-200">
        <UiPagination v-model="state.data.page" :total="state.data.totalPages" />
      </div>
    </div>
  </Page>
</template>
