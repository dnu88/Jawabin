<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import Logo from '../components/Logo.vue'
import LocaleSwitch from '../components/LocaleSwitch.vue'
import { locale } from '../i18n'
import { legal } from '../legal'

const copy = {
  id: {
    privacy: 'Kebijakan Privasi', terms: 'Ketentuan Layanan', 'data-deletion': 'Penghapusan Data', back: 'Kembali',
    updated: 'Diperbarui 31 Desember 2026 · Berlaku untuk sosmio.my.id',
    operator: 'Sosmio dioperasikan oleh Danu Luwih Budiarto (pengembang independen, Indonesia)',
  },
  en: {
    privacy: 'Privacy Policy', terms: 'Terms of Service', 'data-deletion': 'Data Deletion', back: 'Back',
    updated: 'Updated 31 December 2026 · Applies to sosmio.my.id',
    operator: 'Sosmio is operated by Danu Luwih Budiarto (independent developer, Indonesia)',
  },
}
const route = useRoute()
const text = computed(() => copy[locale.value])
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-10">
    <div class="flex items-center justify-between gap-3">
      <RouterLink class="flex items-center gap-2" to="/">
        <Logo class="size-9 text-base-content" />
        <span class="text-lg font-semibold">Sosmio</span>
      </RouterLink>
      <div class="flex items-center gap-2">
        <LocaleSwitch />
        <RouterLink class="link text-sm" to="/">{{ text.back }}</RouterLink>
      </div>
    </div>

    <h1 class="mt-8 text-2xl font-semibold">{{ text[route.name] }}</h1>
    <p class="mt-2 text-sm text-base-content/70">{{ text.updated }}</p>

    <div class="mt-6 space-y-5">
      <section v-for="section in legal[locale][route.name]" :key="section.title">
        <h2 class="text-base font-semibold">{{ section.title }}</h2>
        <p class="mt-1 text-sm leading-relaxed text-base-content/70 wrap-anywhere">{{ section.body }}</p>
      </section>
    </div>

    <p class="mt-8 border-t border-base-300 pt-4 text-sm text-base-content/70">
      {{ text.operator }} ·
      <a class="link" href="mailto:danubudiarto88@gmail.com">danubudiarto88@gmail.com</a>
    </p>
  </div>
</template>
