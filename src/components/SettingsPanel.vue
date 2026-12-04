<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useProgressStore } from '@/stores/progress'
import { useSettingsStore } from '@/stores/settings'
import type { Theme } from '@/domain/types'

const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const progressStore = useProgressStore()

const themes: Theme[] = ['naskh', 'andalus', 'desert', 'night']

function changeLocale(locale: 'id' | 'en'): void {
  settingsStore.setLocale(locale)
  emit('close')
  const stripped = route.path.replace(/^\/en(?=\/|$)/, '') || '/'
  router.push(locale === 'en' ? (stripped === '/' ? '/en' : `/en${stripped}`) : stripped)
}

function resetProgress(): void {
  if (window.confirm(t('settings.resetConfirm'))) {
    progressStore.reset()
    if (route.path === '/lesson' || route.path === '/en/lesson') {
      router.push(settingsStore.settings.locale === 'en' ? '/en' : '/')
    }
    window.alert(t('settings.resetDone'))
  }
}
</script>

<template>
  <div class="settings-backdrop" @click.self="emit('close')" @keydown.esc="emit('close')">
    <section
      class="settings-panel"
      role="dialog"
      aria-modal="true"
      :aria-label="t('settings.title')"
    >
      <header class="settings-panel__header">
        <h2>{{ t('settings.title') }}</h2>
        <button
          type="button"
          class="icon-button"
          :aria-label="t('common.close')"
          @click="emit('close')"
        >
          ✕
        </button>
      </header>

      <div class="settings-group">
        <h3>{{ t('settings.theme') }}</h3>
        <div class="theme-grid">
          <button
            v-for="theme in themes"
            :key="theme"
            type="button"
            class="theme-button"
            :class="{ 'is-selected': settingsStore.settings.theme === theme }"
            :data-preview="theme"
            :aria-pressed="settingsStore.settings.theme === theme"
            @click="settingsStore.setTheme(theme)"
          >
            {{ t(`settings.themes.${theme}`) }}
          </button>
        </div>
      </div>

      <div class="settings-group">
        <h3>{{ t('settings.language') }}</h3>
        <select
          class="select"
          :value="settingsStore.settings.locale"
          :aria-label="t('settings.language')"
          @change="changeLocale(($event.target as HTMLSelectElement).value as 'id' | 'en')"
        >
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      <div class="settings-group">
        <label class="toggle-row">
          <span>{{ t('settings.showKeyboard') }}</span>
          <input
            type="checkbox"
            :checked="settingsStore.settings.showKeyboard"
            @change="settingsStore.toggle('showKeyboard')"
          />
        </label>
        <label class="toggle-row">
          <span>{{ t('settings.showLatinKeys') }}</span>
          <input
            type="checkbox"
            :checked="settingsStore.settings.showLatinKeys"
            @change="settingsStore.toggle('showLatinKeys')"
          />
        </label>
        <label class="toggle-row">
          <span>{{ t('settings.showHarakat') }}</span>
          <input
            type="checkbox"
            :checked="settingsStore.settings.showHarakat"
            @change="settingsStore.toggle('showHarakat')"
          />
        </label>
        <label class="toggle-row">
          <span>{{ t('settings.audio') }}</span>
          <input
            type="checkbox"
            :checked="settingsStore.settings.audioEnabled"
            @change="settingsStore.toggle('audioEnabled')"
          />
        </label>
      </div>

      <button type="button" class="button button--danger" @click="resetProgress">
        {{ t('settings.reset') }}
      </button>
    </section>
  </div>
</template>
