import { afterEach } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'
import { i18n } from '@/i18n'

enableAutoUnmount(afterEach)

afterEach(() => {
  localStorage.clear()
  i18n.global.locale.value = 'id'
  document.documentElement.dataset.theme = 'naskh'
  document.documentElement.lang = 'id'
})

if (typeof window.matchMedia !== 'function') {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
}
