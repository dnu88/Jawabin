<script setup>
import { t } from '../i18n'
</script>

<template>
  <nav class="flex gap-2" :aria-label="t('feature.menu.inbox')">
    <RouterLink v-for="key in ['comment', 'conversation']" :key="key" :to="`/user/${key}`" class="btn btn-sm" exact-active-class="btn-neutral">{{ t(`feature.menu.${key}`) }}</RouterLink>
  </nav>
</template>
