<script setup>
import { locale, setLocale } from '../i18n'
</script>

<template>
  <div class="flex items-center gap-1 text-sm">
    <button v-for="code in ['id', 'en']" :key="code" type="button" class="btn btn-ghost btn-sm uppercase" :class="{ 'font-semibold': locale == code }" :aria-pressed="locale == code" @click="setLocale(code)">{{ code }}</button>
  </div>
</template>
