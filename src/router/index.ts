import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { i18n } from '@/i18n'
import { useSettingsStore } from '@/stores/settings'
import { track } from '@/lib/analytics'
import LandingView from '@/views/LandingView.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    alias: ['/en'],
    name: 'home',
    component: LandingView,
  },
  {
    path: '/lesson',
    alias: ['/en/lesson'],
    name: 'lesson',
    component: () => import('@/views/LessonView.vue'),
  },
  {
    path: '/changelog',
    alias: ['/en/changelog'],
    name: 'changelog',
    component: () => import('@/views/ChangelogView.vue'),
  },
  {
    path: '/feedback',
    alias: ['/en/feedback'],
    name: 'feedback',
    component: () => import('@/views/FeedbackView.vue'),
  },
  {
    path: '/mobile',
    alias: ['/en/mobile'],
    name: 'mobile',
    component: () => import('@/views/MobileFallbackView.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  const locale = to.path === '/en' || to.path.startsWith('/en/') ? 'en' : 'id'
  i18n.global.locale.value = locale
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale
    document.title = i18n.global.t('meta.title')
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', i18n.global.t('meta.description'))
  }
  const settingsStore = useSettingsStore()
  if (settingsStore.settings.locale !== locale) settingsStore.setLocale(locale)
  track('page_view', { path: to.path, locale })
})

export default router
