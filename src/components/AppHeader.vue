<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'
import SettingsPanel from './SettingsPanel.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const uiStore = useUiStore()

const isEnglish = computed(() => route.path === '/en' || route.path.startsWith('/en/'))

function localePath(path: string): string {
  if (path === '/') return isEnglish.value ? '/en' : '/'
  return isEnglish.value ? `/en${path}` : path
}

function switchLanguage(): void {
  const next = isEnglish.value ? 'id' : 'en'
  settingsStore.setLocale(next)
  router.push(translatePath(route.path, next))
}

function translatePath(path: string, locale: 'id' | 'en'): string {
  const stripped = path.replace(/^\/en(?=\/|$)/, '') || '/'
  return locale === 'en' ? (stripped === '/' ? '/en' : `/en${stripped}`) : stripped
}
</script>

<template>
  <header class="site-header">
    <a href="#main" class="skip-link">{{ t('a11y.skip') }}</a>
    <div class="site-header__inner">
      <RouterLink :to="localePath('/')" class="brand">
        <span class="brand__latin">Type.</span><span class="brand__arabic" lang="ar">عربي</span>
      </RouterLink>

      <nav class="site-nav" :aria-label="t('a11y.mainNav')">
        <RouterLink :to="localePath('/')">{{ t('nav.home') }}</RouterLink>
        <RouterLink :to="localePath('/lesson')">{{ t('nav.lesson') }}</RouterLink>
        <RouterLink :to="localePath('/changelog')">{{ t('nav.changelog') }}</RouterLink>
        <RouterLink :to="localePath('/feedback')">{{ t('nav.feedback') }}</RouterLink>
      </nav>

      <div class="site-header__actions">
        <button type="button" class="button button--ghost" @click="switchLanguage">
          {{ isEnglish ? 'ID' : 'EN' }}
        </button>
        <button
          type="button"
          class="button button--ghost"
          :aria-label="t('nav.settings')"
          @click="uiStore.openOverlay()"
        >
          ⚙
        </button>
      </div>
    </div>
  </header>
  <SettingsPanel v-if="uiStore.overlayOpen" @close="uiStore.closeOverlay()" />
</template>
