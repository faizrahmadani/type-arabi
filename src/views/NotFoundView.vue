<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSettingsStore } from '@/stores/settings'

const { t } = useI18n()
const settingsStore = useSettingsStore()
</script>

<template>
  <div class="section section--narrow prose">
    <p class="eyebrow">404</p>
    <h1>{{ t('notFound.title') }}</h1>
    <p>{{ t('notFound.body') }}</p>
    <RouterLink
      :to="settingsStore.settings.locale === 'en' ? '/en' : '/'"
      class="button button--primary"
    >
      {{ t('notFound.back') }}
    </RouterLink>
  </div>
</template>
