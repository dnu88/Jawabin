import { createRouter, createWebHistory } from 'vue-router'
import { visibleSettingItems } from './menu'
import { authEnabled, authReady, recovering, session } from './auth'
import { openedBadLink } from './supabase'

const Placeholder = () => import('./pages/Placeholder.vue')

const settingPages = {
  profile: () => import('./pages/setting/Profile.vue'),
  session: () => import('./pages/setting/Session.vue'),
  activity: () => import('./pages/setting/Activity.vue'),
  twofactor: () => import('./pages/setting/TwoFactor.vue'),
  transaction: () => import('./pages/setting/Transaction.vue'),
  notification: () => import('./pages/setting/Notification.vue'),
  ai: () => import('./pages/setting/AI.vue'),
  api: () => import('./pages/setting/API.vue'),
  developer: () => import('./pages/setting/Developer.vue'),
  webhook: () => import('./pages/setting/Webhook.vue'),
  tikwm: () => import('./pages/setting/Tikwm.vue'),
  redeem: () => import('./pages/setting/Redeem.vue'),
  connected_app: () => import('./pages/setting/ConnectedApp.vue'),
}

// Omitted demo pages fall through to the localized /user placeholder, even on deep links.
const settingChildren = visibleSettingItems(authEnabled).map((item) => ({
  path: item.path.replace('/user/setting/', ''),
  name: `user-setting-${item.key}`,
  component: settingPages[item.key],
  meta: { settingKey: item.key },
}))

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('./pages/Home.vue') },
    { path: '/login', name: 'login', component: () => import('./pages/Login.vue') },
    { path: '/reset-password', name: 'reset-password', component: () => import('./pages/ResetPassword.vue') },
    { path: '/privacy', name: 'privacy', component: () => import('./pages/Legal.vue') },
    { path: '/terms', name: 'terms', component: () => import('./pages/Legal.vue') },
    { path: '/data-deletion', name: 'data-deletion', component: () => import('./pages/Legal.vue') },
    {
      path: '/user',
      name: 'user',
      component: () => import('./layouts/User.vue'),
      children: [
        { path: '', redirect: '/user/dashboard' },
        { path: 'dashboard', name: 'user-dashboard', component: () => import('./pages/Dashboard.vue') },
        {
          path: 'setting',
          name: 'user-setting',
          component: () => import('./pages/Setting.vue'),
          children: settingChildren,
        },
        { path: 'account', name: 'user-account', component: () => import('./pages/Account.vue') },
        { path: 'comment', name: 'user-comment', component: () => import('./pages/Comment.vue') },
        { path: 'conversation', name: 'user-conversation', component: () => import('./pages/Conversation.vue') },
        { path: 'report', name: 'user-report', component: () => import('./pages/Report.vue') },
        { path: 'contact', name: 'user-contact', component: () => import('./pages/Contact.vue') },
        { path: 'schedule', name: 'user-schedule', component: () => import('./pages/Schedule.vue') },
        { path: 'automation', name: 'user-automation', component: () => import('./pages/Automation.vue') },
        { path: ':pathMatch(.*)*', name: 'user-placeholder', component: Placeholder },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/user/dashboard' },
  ],
})

// With Supabase configured, everything except the public pages needs a session.
// The public pages exist so a visitor can read who runs the service and what it
// does before being asked for credentials.
const PUBLIC = new Set(['home', 'login', 'privacy', 'terms', 'data-deletion'])
let badLink = openedBadLink
router.beforeEach(async (to) => {
  if (!authEnabled) return ['login', 'reset-password'].includes(to.name) ? '/' : true
  await authReady
  if (badLink) {
    badLink = false
    return { name: 'login', query: { link: 'expired' } }
  }
  // The link signs the person in, but its only purpose is choosing a new password.
  if (recovering.value && session.value) return to.name == 'reset-password' || { name: 'reset-password' }
  if (to.name == 'reset-password') return session.value ? '/user/setting/profile' : '/login'
  if (!session.value && !PUBLIC.has(to.name)) return { name: 'login', query: { next: to.fullPath } }
  if (session.value && to.name == 'login') return '/user/dashboard'
  return true
})

export default router
