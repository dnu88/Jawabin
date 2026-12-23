<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { t } from '../i18n'
import { signOut, updatePassword } from '../auth'
import { showToast } from '../toast'

const router = useRouter()
const state = reactive({ password: '', loading: false, error: '' })

async function submit() {
  if (state.loading) return
  state.error = state.password.length < 8 ? t('auth.short') : ''
  if (state.error) return
  state.loading = true
  try {
    await updatePassword(state.password)
    showToast(t('auth.reset.saved'), 'success')
    router.replace('/user/dashboard')
  } catch (error) {
    state.error = error.message
  }
  state.loading = false
}

async function cancel() {
  await signOut().catch(() => {})
  router.replace('/login')
}
</script>

<template>
  <main class="w-full min-h-dvh bg-base-100 flex items-center justify-center p-4">
    <form class="w-full max-w-sm border border-base-300 rounded-2xl p-6 flex flex-col gap-4" @submit.prevent="submit">
      <h1 class="text-xl font-semibold">{{ t('auth.reset.title') }}</h1>
      <div class="flex flex-col gap-1">
        <label for="reset-password" class="text-sm font-medium">{{ t('auth.reset.password') }}</label>
        <input id="reset-password" v-model="state.password" type="password" class="w-full input" autocomplete="new-password" />
        <span class="text-xs text-base-content/60">{{ t('auth.passwordHint') }}</span>
      </div>
      <span v-if="state.error" class="text-sm text-error" role="alert">{{ state.error }}</span>
      <button class="btn btn-primary" :disabled="state.loading">{{ t('auth.reset.save') }}</button>
      <button type="button" class="btn btn-ghost btn-sm" @click="cancel">{{ t('common.cancel') }}</button>
    </form>
  </main>
</template>
