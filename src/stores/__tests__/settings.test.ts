import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useSettingsStore } from '@/stores/settings'
import { SETTINGS_KEY } from '@/domain/storage'
import { i18n } from '@/i18n'

describe('settings store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('persists theme and locale changes', () => {
    const store = useSettingsStore()
    store.setTheme('night')
    store.setLocale('en')

    expect(store.settings.theme).toBe('night')
    expect(store.settings.locale).toBe('en')
    expect(document.documentElement.dataset.theme).toBe('night')
    expect(document.documentElement.lang).toBe('en')
    expect(i18n.global.locale.value).toBe('en')

    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as {
      theme?: string
      locale?: string
    }
    expect(stored.theme).toBe('night')
    expect(stored.locale).toBe('en')
  })

  it('toggles booleans without mutating other settings', () => {
    const store = useSettingsStore()
    store.setTheme('desert')
    store.toggle('showKeyboard')
    store.toggle('audioEnabled')

    expect(store.settings.showKeyboard).toBe(false)
    expect(store.settings.audioEnabled).toBe(false)
    expect(store.settings.theme).toBe('desert')
    expect(store.settings.locale).toBe('id')
  })

  it('applies locale/theme before persistence so blocked storage cannot abort', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError')
    })
    const store = useSettingsStore()

    expect(() => store.setLocale('en')).not.toThrow()
    expect(() => store.setTheme('night')).not.toThrow()
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dataset.theme).toBe('night')
  })
})
