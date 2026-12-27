<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { t, locale, setLocale } from '../i18n'
import { user } from '../api'
import { authEnabled, signOut } from '../auth'
import { phoneMore, phoneTabs, visibleSidebar } from '../menu'
import Logo from '../components/Logo.vue'

const { groups: sidebarGroups, extras: sidebarExtras } = visibleSidebar(authEnabled)
const route = useRoute()
const router = useRouter()

async function logout() {
  await signOut().catch(() => {})
  router.replace('/login')
}

function stored(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

const collapsed = ref(stored('sidebar') == 'collapsed')
function toggleCollapsed() {
  collapsed.value = !collapsed.value
  store('sidebar', collapsed.value ? 'collapsed' : 'expanded')
}

const dark = ref(
  (stored('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) == 'dark',
)
function applyTheme() {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
}
function toggleTheme() {
  dark.value = !dark.value
  store('theme', dark.value ? 'dark' : 'light')
  applyTheme()
}
applyTheme()
document.documentElement.lang = locale.value

// Comments and DMs share one menu entry, which points at the comments.
const here = computed(() => (route.path == '/user/conversation' ? '/user/comment' : route.path))
const isActive = (path) => here.value == path || here.value.startsWith(`${path}/`)
const icon = (name, active) => `mingcute:${name}-${active ? 'fill' : 'line'}`
const itemClass = (path) =>
  isActive(path) ? 'is-active font-semibold' : 'text-base-content/70 hover:text-base-content'

const morePaths = phoneMore(authEnabled).map((item) => item.path)
const isTabActive = (tab) => isActive(tab.path) || (tab.key == 'more' && morePaths.some(isActive))
const tabLabel = (tab) => t(tab.key == 'more' ? 'feature.sidebar.more' : `feature.menu.${tab.key}`)
</script>

<template>
  <div class="w-full h-dvh">
    <div class="w-full h-full flex lg:flex-row flex-col justify-between">
      <aside
        class="lg:flex hidden shrink-0 h-full flex-col border-e border-base-300 bg-base-200 transition-[width] duration-200 ease-out"
        :class="collapsed ? 'w-16' : 'w-64'"
      >
        <div class="h-14 shrink-0 flex items-center" :class="collapsed ? 'justify-center' : 'justify-between pl-5 pr-3'">
          <RouterLink to="/user/dashboard" class="flex items-center gap-2" :aria-label="collapsed ? 'Sosmio' : undefined">
            <Logo class="size-6 shrink-0 text-base-content" />
            <span v-if="!collapsed" class="font-semibold tracking-tight">Sosmio</span>
          </RouterLink>
          <button
            v-if="!collapsed"
            class="btn btn-ghost btn-sm btn-square text-base-content/70"
            :aria-label="t('feature.sidebar.collapse')"
            :title="t('feature.sidebar.collapse')"
            @click="toggleCollapsed"
          >
            <Icon icon="mingcute:layout-leftbar-close-line" class="text-lg" />
          </button>
        </div>
        <button
          v-if="collapsed"
          class="mx-auto mb-2 flex size-10 items-center justify-center rounded-[0.5rem] text-base-content/70 hover:bg-base-200 hover:text-base-content cursor-pointer"
          :aria-label="t('feature.sidebar.expand')"
          :title="t('feature.sidebar.expand')"
          @click="toggleCollapsed"
        >
          <Icon icon="mingcute:layout-leftbar-open-line" class="text-lg" />
        </button>

        <nav class="nav flex-1 overflow-y-auto overflow-x-hidden px-3 pt-2 pb-6 flex flex-col gap-4">
          <div v-for="group in sidebarGroups" :key="group.key" class="flex flex-col gap-0.5">
            <RouterLink
              v-for="item in group.items"
              :key="item.key"
              :to="item.path"
              class="nav-item relative"
              :class="[collapsed ? 'is-collapsed' : '', itemClass(item.path)]"
              :title="collapsed ? t(`feature.menu.${item.key}`) : undefined"
              :aria-label="collapsed ? t(`feature.menu.${item.key}`) : undefined"
            >
              <Icon :icon="icon(item.icon, isActive(item.path))" class="text-lg shrink-0" />
              <span v-if="!collapsed" class="truncate">{{ t(`feature.menu.${item.key}`) }}</span>
            </RouterLink>
          </div>
        </nav>

        <div class="shrink-0 border-t border-base-300 p-3 flex flex-col gap-2.5">
          <div class="flex flex-col gap-0.5">
            <RouterLink
              v-for="item in sidebarExtras"
              :key="item.key"
              :to="item.path"
              class="nav-item"
              :class="[collapsed ? 'is-collapsed' : '', itemClass(item.path)]"
              :title="collapsed ? t(`feature.menu.${item.key}`) : undefined"
              :aria-label="collapsed ? t(`feature.menu.${item.key}`) : undefined"
            >
              <Icon :icon="icon(item.icon, isActive(item.path))" class="text-lg shrink-0" />
              <span v-if="!collapsed" class="truncate">{{ t(`feature.menu.${item.key}`) }}</span>
            </RouterLink>
          </div>

          <div class="dropdown dropdown-top w-full" :class="{ 'mx-auto w-auto': collapsed }">
            <div tabindex="0" role="button" class="flex items-center gap-2.5 rounded-[0.5rem] p-1.5 hover:bg-base-200 cursor-pointer">
              <span class="size-8 rounded-full shrink-0 bg-base-200 flex items-center justify-center text-sm font-semibold">
                {{ user.name.charAt(0) }}
              </span>
              <template v-if="!collapsed">
                <div class="min-w-0 flex-1">
                  <div class="text-sm font-medium truncate">{{ user.name }}</div>
                  <div class="text-xs text-base-content/70 truncate">{{ user.email }}</div>
                </div>
                <Icon icon="mingcute:selector-vertical-line" class="shrink-0 text-base-content/70" />
              </template>
            </div>
            <div tabindex="0" class="dropdown-content z-50 w-64 rounded-[0.75rem] border border-base-300 bg-base-100 p-2 shadow-lg mb-1">
              <div class="flex items-center justify-between gap-3 px-2.5 py-2 text-sm">
                <span class="flex items-center gap-2.5 text-base-content/80">
                  <Icon icon="mingcute:translate-2-line" class="text-base" />
                  {{ t('feature.sidebar.language') }}
                </span>
                <div class="flex p-0.5 bg-base-200 rounded-[0.4rem]">
                  <button
                    v-for="code in ['en', 'id']"
                    :key="code"
                    class="px-2 py-0.5 text-xs font-medium uppercase rounded-[0.3rem] cursor-pointer"
                    :class="locale == code ? 'bg-base-100 shadow-sm' : 'text-base-content/70'"
                    @click="setLocale(code)"
                  >
                    {{ code }}
                  </button>
                </div>
              </div>
              <label class="flex items-center justify-between gap-3 px-2.5 py-2 text-sm cursor-pointer">
                <span class="flex items-center gap-2.5 text-base-content/80">
                  <Icon icon="mingcute:moon-line" class="text-base" />
                  {{ t('feature.sidebar.theme') }}
                </span>
                <input type="checkbox" class="toggle toggle-sm" :checked="dark" @change="toggleTheme" />
              </label>
              <template v-if="authEnabled">
                <div class="my-1 h-px bg-base-300" />
                <button
                  class="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-error rounded-[0.5rem] hover:bg-error/10 cursor-pointer"
                  @click="logout"
                >
                  <Icon icon="mingcute:exit-line" class="text-base" />
                  {{ t('auth.logout') }}
                </button>
              </template>
            </div>
          </div>
        </div>
      </aside>

      <main class="w-full h-full overflow-y-auto bg-base-200 min-h-0">
        <RouterView />
      </main>

      <nav class="w-full lg:hidden shrink-0 border-t border-base-300 bg-base-100 pb-[env(safe-area-inset-bottom)]">
        <div class="grid grid-cols-5">
          <RouterLink v-for="tab in phoneTabs" :key="tab.key" :to="tab.path" class="tab-item" :class="{ 'is-active': isTabActive(tab) }">
            <Icon :icon="icon(tab.icon, isTabActive(tab))" class="text-xl" />
            <span class="tab-label truncate max-w-full px-1">{{ tabLabel(tab) }}</span>
          </RouterLink>
        </div>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.nav {
  mask-image: linear-gradient(to bottom, black calc(100% - 1.5rem), transparent);
}
.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  height: 2.375rem;
  padding: 0 0.875rem;
  font-size: 0.9375rem;
  transition: color 0.15s ease;
}
.nav-item.is-collapsed {
  justify-content: center;
  width: 2.5rem;
  margin: 0 auto;
  padding: 0;
}
.nav-item.is-active::before,
.tab-item.is-active::before {
  content: '';
  position: absolute;
  border-radius: 2px;
  background: var(--color-primary);
}
.nav-item.is-active::before {
  left: 0;
  width: 3px;
  height: 1.25rem;
}
.tab-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  padding: 0.75rem 0 0.625rem;
  color: color-mix(in oklab, var(--color-base-content) 70%, transparent);
}
.tab-item.is-active {
  color: var(--color-base-content);
}
.tab-item.is-active::before {
  top: 0;
  width: 1.5rem;
  height: 3px;
}
.tab-label {
  font-size: 0.6875rem;
  line-height: 1;
  font-weight: 500;
}
</style>
