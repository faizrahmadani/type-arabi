import { createI18n } from 'vue-i18n'
import { loadLocale } from '@/domain/storage'
import en from './messages/en'
import id from './messages/id'

export const i18n = createI18n({
  legacy: false,
  locale: loadLocale(),
  fallbackLocale: 'id',
  messages: { id, en },
})

export function setLocale(locale: 'id' | 'en'): void {
  i18n.global.locale.value = locale
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}
