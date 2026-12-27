<script setup>
import { onMounted, reactive } from 'vue'
import { Icon } from '@iconify/vue'
import UiModal from '../../components/UiModal.vue'
import { t } from '../../i18n'
import { getKnowledge, removeKnowledge, saveKnowledge } from '../../api'
import { showToast } from '../../toast'
import { confirm } from '../../confirm'

const props = defineProps({ accounts: { type: Array, default: () => [] } })
const state = reactive({ loading: true, docs: [] })
const form = reactive({ open: false, id: '', loading: false, error: '', topic: '', content: '', accountId: '' })
const accountName = (id) => `@${props.accounts.find((account) => account._id == id)?.username || '?'}`

async function load() {
  try {
    state.docs = await getKnowledge()
  } catch (error) {
    showToast(error.message, 'error')
  }
  state.loading = false
}

function openForm(doc = {}) {
  Object.assign(form, { open: true, id: doc._id || '', loading: false, error: '', topic: doc.topic || '', content: doc.content || '', accountId: doc.accountId || '' })
}
defineExpose({ openForm })

async function submit() {
  if (form.loading) return
  form.error = form.topic.trim() && form.content.trim() ? '' : t('knowledge.required')
  if (form.error) return
  form.loading = true
  try {
    await saveKnowledge(form.id, { topic: form.topic.trim(), content: form.content.trim(), accountId: form.accountId })
    showToast(t('knowledge.saved'), 'success')
    form.open = false
    load()
  } catch (error) {
    form.error = error.message
  }
  form.loading = false
}

function remove(doc) {
  confirm({
    title: t('knowledge.removeTitle'),
    message: t('knowledge.removeMessage', { name: doc.topic }),
    onConfirm: async () => {
      try {
        await removeKnowledge(doc._id)
        load()
      } catch (error) {
        showToast(error.message, 'error')
      }
    },
  })
}

onMounted(load)
</script>

<template>
  <p class="text-sm text-base-content/70">{{ t('knowledge.hint') }} <RouterLink to="/user/setting/ai" class="underline">{{ t('knowledge.setup') }}</RouterLink></p>
  <div v-if="state.loading" class="w-full flex justify-center py-12"><span class="loading loading-sm" /></div>
  <p v-else-if="!state.docs.length" class="py-10 text-center text-sm text-base-content/60">{{ t('knowledge.empty') }}</p>
  <ul v-else class="flex flex-col gap-2">
    <li v-for="doc in state.docs" :key="doc._id" class="flex items-start gap-2 bg-base-100 rounded-md p-4">
      <div class="flex-1 min-w-0">
        <h2 class="text-sm font-semibold wrap-anywhere">{{ doc.topic }}</h2>
        <p class="text-sm text-base-content/70 whitespace-pre-line line-clamp-3 wrap-anywhere">{{ doc.content }}</p>
        <p v-if="doc.accountId" class="mt-1 text-xs text-base-content/60">{{ t('knowledge.only', { account: accountName(doc.accountId) }) }}</p>
      </div>
      <button class="btn btn-sm btn-square btn-ghost" :aria-label="t('knowledge.edit')" @click="openForm(doc)"><Icon icon="mingcute:edit-2-line" /></button>
      <button class="btn btn-sm btn-square btn-ghost text-error" :aria-label="t('knowledge.remove')" @click="remove(doc)"><Icon icon="mingcute:delete-2-line" /></button>
    </li>
  </ul>

  <UiModal v-model="form.open" :title="t(form.id ? 'knowledge.edit' : 'knowledge.add')">
    <form class="w-full flex flex-col gap-4" @submit.prevent="submit">
      <div class="flex flex-col gap-1">
        <label for="fact-topic" class="text-xs text-base-content/70">{{ t('knowledge.topic') }}</label>
        <input id="fact-topic" v-model="form.topic" type="text" maxlength="200" class="w-full input" :placeholder="t('knowledge.topicExample')" />
      </div>
      <div class="flex flex-col gap-1">
        <label for="fact-content" class="text-xs text-base-content/70">{{ t('knowledge.content') }}</label>
        <textarea id="fact-content" v-model="form.content" rows="5" maxlength="4000" class="w-full textarea" />
        <p class="text-xs text-base-content/60">{{ t('knowledge.private') }}</p>
      </div>
      <div class="flex flex-col gap-1">
        <label for="fact-account" class="text-xs text-base-content/70">{{ t('knowledge.account') }}</label>
        <select id="fact-account" v-model="form.accountId" class="w-full select">
          <option value="">{{ t('automation.all') }}</option>
          <option v-for="account in accounts" :key="account._id" :value="account._id">@{{ account.username }}</option>
        </select>
      </div>
      <span v-if="form.error" class="text-xs text-error" role="alert">{{ form.error }}</span>
      <button type="submit" class="btn btn-primary" :disabled="form.loading">{{ t('automation.form.save') }}</button>
    </form>
  </UiModal>
</template>
