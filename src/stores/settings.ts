import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { DEFAULT_SETTINGS, loadSettings, saveLocale, saveSettings } from '@/domain/storage'
import type { Locale, Settings, Theme } from '@/domain/types'
import { setLocale as applyLocale } from '@/i18n'
import { track } from '@/lib/analytics'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<Settings>(loadSettings())

  const locale = computed(() => settings.value.locale)
  const theme = computed(() => settings.value.theme)

  function applyTheme(theme: Theme): void {
    if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme
  }

  function persist(): void {
    // Apply first so blocked/quota storage never prevents the UI from updating.
    applyTheme(settings.value.theme)
    applyLocale(settings.value.locale)
    saveSettings(settings.value)
    saveLocale(settings.value.locale)
  }

  function setTheme(theme: Theme): void {
    settings.value = { ...settings.value, theme }
    persist()
    track('settings_change', { key: 'theme', value: theme })
  }

  function setLocale(locale: Locale): void {
    settings.value = { ...settings.value, locale }
    persist()
    track('settings_change', { key: 'locale', value: locale })
  }

  function toggle(key: 'showKeyboard' | 'showLatinKeys' | 'showHarakat' | 'audioEnabled'): void {
    settings.value = { ...settings.value, [key]: !settings.value[key] }
    persist()
    track('settings_change', { key, value: settings.value[key] })
  }

  function resetSettings(): void {
    settings.value = { ...DEFAULT_SETTINGS, locale: settings.value.locale }
    persist()
  }

  applyTheme(settings.value.theme)
  applyLocale(settings.value.locale)

  return {
    settings,
    locale,
    theme,
    setTheme,
    setLocale,
    toggle,
    resetSettings,
  }
})
