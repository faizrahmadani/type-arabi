<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { useSettingsStore } from '@/stores/settings'

const { t } = useI18n()
const route = useRoute()
const settingsStore = useSettingsStore()

const isEnglish = computed(() => route.path === '/en' || route.path.startsWith('/en/'))
const prefix = computed(() => (isEnglish.value ? '/en' : ''))
</script>

<template>
  <div class="app-shell">
    <AppHeader />
    <main id="main" class="app-main" tabindex="-1">
      <RouterView />
    </main>
    <footer class="site-footer">
      <div class="site-footer__inner">
        <div>
          <p class="brand brand--footer">
            <span class="brand__latin">Type.</span><span class="brand__arabic" lang="ar">عربي</span>
          </p>
          <p class="muted">{{ t('footer.tagline') }}</p>
        </div>
        <nav class="site-footer__links" :aria-label="t('a11y.mainNav')">
          <RouterLink :to="`${prefix}/changelog`">{{ t('nav.changelog') }}</RouterLink>
          <RouterLink :to="`${prefix}/feedback`">{{ t('nav.feedback') }}</RouterLink>
          <RouterLink :to="`${prefix}/lesson`">{{ t('nav.lesson') }}</RouterLink>
        </nav>
        <div class="site-footer__meta">
          <p class="muted">{{ t('footer.builtWith') }}</p>
          <p class="muted">{{ t('footer.copyright') }}</p>
          <p class="muted">{{ settingsStore.settings.locale.toUpperCase() }}</p>
        </div>
      </div>
    </footer>
  </div>
</template>
