<script setup>
import { computed, reactive, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { getStarters, saveStarters } from '../../api'
import { showToast } from '../../toast'
import { t } from '../../i18n'

const props = defineProps({ accounts: { type: Array, default: () => [] } })
const usable = computed(() => props.accounts.filter((account) => account.platform == 'instagram'))
const state = reactive({ accountId: '', loading: false, failed: '', saving: false, error: '', items: [], others: [] })

async function load() {
  const id = state.accountId
  Object.assign(state, { loading: true, failed: '', error: '', items: [], others: [] })
  try {
    const result = await getStarters(id)
    if (id == state.accountId) Object.assign(state, result)
  } catch (error) {
    if (id == state.accountId) state.failed = error.message
  }
  if (id == state.accountId) state.loading = false
}

async function submit() {
  if (state.saving) return
  state.error = state.items.every((item) => item.question.trim() && item.answer.trim()) ? '' : t('starters.required')
  if (state.error) return
  state.saving = true
  try {
    Object.assign(state, await saveStarters(state.accountId, state.items))
    showToast(t('starters.saved'), 'success')
  } catch (error) {
    state.error = error.message
  }
  state.saving = false
}

watch(usable, (list) => { if (!state.accountId && list.length) state.accountId = list[0]._id }, { immediate: true })
watch(() => state.accountId, (id) => id && load(), { immediate: true })
</script>

<template>
  <p class="text-sm text-base-content/70">{{ t('starters.hint') }}</p>
  <p v-if="!usable.length" class="panel p-5 text-sm">{{ t('starters.noAccount') }}</p>
  <template v-else>
    <div v-if="usable.length > 1" class="flex flex-col gap-1">
      <label for="starter-account" class="text-xs text-base-content/70">{{ t('automation.form.account') }}</label>
      <select id="starter-account" v-model="state.accountId" class="w-full select" :disabled="state.saving">
        <option v-for="account in usable" :key="account._id" :value="account._id">@{{ account.username }}</option>
      </select>
    </div>
    <div v-if="state.loading" class="flex justify-center py-12"><span class="loading loading-sm" /></div>
    <div v-else-if="state.failed" class="panel p-5 text-sm" role="alert">
      {{ state.failed }}
      <button class="btn btn-sm ml-2" @click="load">{{ t('dashboard.retry') }}</button>
    </div>
    <form v-else class="flex flex-col gap-3" @submit.prevent="submit">
      <p v-if="state.others.length" class="panel p-4 text-sm text-warning">{{ t('starters.others', { questions: state.others.join(', ') }) }}</p>
      <fieldset v-for="(item, index) in state.items" :key="index" class="panel p-4 flex flex-col gap-3">
        <div class="flex items-end gap-2">
          <div class="flex-1 min-w-0 flex flex-col gap-1">
            <label :for="`starter-question-${index}`" class="text-xs text-base-content/70">{{ t('starters.question', { n: index + 1 }) }}</label>
            <input :id="`starter-question-${index}`" v-model="item.question" type="text" maxlength="80" class="w-full input" />
          </div>
          <button type="button" class="btn btn-square btn-ghost text-error" :aria-label="t('starters.remove')" @click="state.items.splice(index, 1)"><Icon icon="mingcute:delete-2-line" /></button>
        </div>
        <div class="flex flex-col gap-1">
          <label :for="`starter-answer-${index}`" class="text-xs text-base-content/70">{{ t('starters.answer') }}</label>
          <textarea :id="`starter-answer-${index}`" v-model="item.answer" rows="2" maxlength="1000" class="w-full textarea" />
        </div>
      </fieldset>
      <button v-if="state.items.length < 4" type="button" class="btn" @click="state.items.push({ question: '', answer: '' })"><Icon icon="mingcute:add-line" />{{ t('starters.add') }}</button>
      <span v-if="state.error" class="text-xs text-error" role="alert">{{ state.error }}</span>
      <button type="submit" class="btn btn-primary" :disabled="state.saving">{{ t('starters.save') }}</button>
    </form>
  </template>
</template>
