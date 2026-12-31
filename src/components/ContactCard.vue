<script setup>
import { reactive, watch } from 'vue'
import UiModal from './UiModal.vue'
import { saveContact } from '../api'
import { showToast } from '../toast'
import { t, toLocal } from '../i18n'

const props = defineProps({ contact: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])
const stages = ['new', 'talking', 'interested', 'won', 'lost']
const form = reactive({ stage: '', tags: '', email: '', phone: '', note: '', followUpAt: '', followUpNote: '' })
const state = reactive({ loading: false, error: '' })
let before = {}

watch(() => props.contact, (contact) => {
  if (!contact) return
  before = { stage: contact.stage, tags: contact.tags.join(', '), email: contact.email, phone: contact.phone, note: contact.note, followUpAt: contact.followUpAt ? toLocal(contact.followUpAt) : '', followUpNote: contact.followUpNote }
  Object.assign(form, before)
  Object.assign(state, { loading: false, error: '' })
}, { immediate: true })

const encode = { tags: (value) => value.split(',').map((tag) => tag.trim()).filter(Boolean), followUpAt: (value) => (value ? new Date(value).toISOString() : '') }

async function submit() {
  if (state.loading) return
  // Untouched fields stay out, so an answer the bot saved meanwhile is kept.
  const changed = Object.keys(form).filter((key) => form[key] != before[key])
  if (!changed.length) return emit('close')
  Object.assign(state, { loading: true, error: '' })
  try {
    const { accountId, personId } = props.contact
    emit('saved', await saveContact({ accountId, personId, ...Object.fromEntries(changed.map((key) => [key, encode[key]?.(form[key]) ?? form[key]])) }))
    showToast(t('contact.saved'), 'success')
    emit('close')
  } catch (error) {
    state.error = error.message
  }
  state.loading = false
}

function finishFollowUp() {
  Object.assign(form, { followUpAt: '', followUpNote: '' })
  submit()
}
</script>

<template>
  <UiModal :model-value="!!contact" :title="contact?.name" @close="emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <p class="-mt-3 text-xs text-base-content/70">@{{ contact.account }}, {{ t('contact.comments', { count: contact.comments }) }}</p>
      <p v-if="contact.dmStopped" class="text-sm">{{ t('contact.dmStopped') }}</p>
      <fieldset>
        <legend class="mb-1 text-xs text-base-content/70">{{ t('contact.stage') }}</legend>
        <div class="flex flex-wrap gap-1.5">
          <button v-for="stage in stages" :key="stage" type="button" class="btn btn-sm" :class="{ 'btn-neutral': form.stage == stage }" :aria-pressed="form.stage == stage" @click="form.stage = stage">{{ t(`contact.stages.${stage}`) }}</button>
        </div>
      </fieldset>
      <div v-for="[key, type] in [['tags', 'text'], ['email', 'email'], ['phone', 'tel']]" :key="key" class="flex flex-col gap-1">
        <label :for="`contact-${key}`" class="text-xs text-base-content/70">{{ t(`contact.${key}`) }}</label>
        <input :id="`contact-${key}`" v-model="form[key]" :type="type" maxlength="650" class="w-full input" />
      </div>
      <div class="flex flex-col gap-1">
        <label for="contact-note" class="text-xs text-base-content/70">{{ t('contact.note') }}</label>
        <textarea id="contact-note" v-model="form.note" rows="3" maxlength="2000" class="w-full textarea" />
      </div>
      <div class="flex flex-col gap-1">
        <label for="contact-time" class="text-xs text-base-content/70">{{ t('contact.followUp') }}</label>
        <input id="contact-time" v-model="form.followUpAt" type="datetime-local" class="w-full input" />
        <input v-if="form.followUpAt" v-model="form.followUpNote" type="text" maxlength="500" class="w-full input" :placeholder="t('contact.followUpNote')" :aria-label="t('contact.followUpNote')" />
        <p class="text-xs text-base-content/70">{{ t('contact.followUpHint') }}</p>
      </div>
      <span v-if="state.error" class="text-xs text-error" role="alert">{{ state.error }}</span>
      <div class="flex flex-wrap gap-2">
        <button v-if="contact.followUpAt" type="button" class="btn flex-1" :disabled="state.loading" @click="finishFollowUp">{{ t('contact.followUpDone') }}</button>
        <button type="submit" class="btn btn-primary flex-1" :disabled="state.loading">{{ t('automation.form.save') }}</button>
      </div>
    </form>
  </UiModal>
</template>
