<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSettingsStore } from '@/stores/settings'

const { t } = useI18n()
const settingsStore = useSettingsStore()
</script>

<template>
  <div class="section section--narrow prose">
    <h1>{{ t('mobile.title') }}</h1>
    <p>{{ t('mobile.body') }}</p>
    <p class="muted">{{ t('mobile.hint') }}</p>
    <RouterLink
      :to="settingsStore.settings.locale === 'en' ? '/en' : '/'"
      class="button button--primary"
    >
      {{ t('mobile.back') }}
    </RouterLink>
  </div>
</template>
