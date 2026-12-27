<script setup>
import { Icon } from '@iconify/vue'
import { t } from '../i18n'

defineProps({ title: { type: String, default: '' }, description: { type: String, default: '' }, back: { type: String, default: '/user/setting' }, wide: { type: Boolean, default: false } })
</script>

<template>
  <div class="w-full lg:p-8 p-4">
    <div class="w-full mx-auto flex flex-col gap-5" :class="wide ? 'max-w-5xl' : 'max-w-3xl'">
      <div class="w-full flex items-start gap-2">
        <RouterLink
          v-if="back"
          :to="back"
          class="lg:hidden btn btn-sm btn-square btn-ghost -ml-1.5 mt-0.5 shrink-0"
          :aria-label="t('setting.back')"
        >
          <Icon icon="mingcute:left-line" class="text-lg" />
        </RouterLink>
        <div class="flex-1 min-w-0 flex flex-col gap-0.5">
          <h1 class="text-2xl font-semibold tracking-tight">{{ title }}</h1>
          <p v-if="description" class="text-sm text-base-content/70">{{ description }}</p>
        </div>
        <div v-if="$slots.action" class="shrink-0"><slot name="action" /></div>
      </div>
      <slot />
    </div>
  </div>
</template>
