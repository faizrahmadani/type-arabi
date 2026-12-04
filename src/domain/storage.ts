import { emptyProgress } from './stats'
import type { Locale, Progress, Settings, Theme } from './types'

export const PROGRESS_KEY = 'type-arabi.progress.v1'
export const SETTINGS_KEY = 'type-arabi.settings.v1'
export const LOCALE_KEY = 'type-arabi.locale'

export const DEFAULT_SETTINGS: Settings = {
  locale: 'id',
  theme: 'naskh',
  showKeyboard: true,
  showLatinKeys: true,
  showHarakat: true,
  audioEnabled: true,
}

const THEMES: readonly Theme[] = ['naskh', 'andalus', 'desert', 'night']
const LOCALES: readonly Locale[] = ['id', 'en']

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function readJson(key: string): unknown {
  const store = storage()
  if (!store) return null
  try {
    const raw = store.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isValidProgress(value: unknown): value is Progress {
  if (!isRecord(value)) return false
  if (value.version !== 1) return false
  if (!isRecord(value.keys) || !isRecord(value.phrases)) return false
  if (!isFiniteNumber(value.lessonCount) || value.lessonCount < 0) return false
  if (!isFiniteNumber(value.createdAt) || !isFiniteNumber(value.lastSavedAt)) return false

  for (const stats of Object.values(value.keys)) {
    if (!isRecord(stats)) return false
    if (typeof stats.keyId !== 'string') return false
    for (const field of [
      'seen',
      'correct',
      'incorrect',
      'totalTimeMs',
      'timedCount',
      'lastSeenAt',
    ] as const) {
      if (!isFiniteNumber(stats[field]) || (stats[field] as number) < 0) return false
    }
    if ((stats.correct as number) + (stats.incorrect as number) > (stats.seen as number)) {
      return false
    }
  }

  for (const stats of Object.values(value.phrases)) {
    if (!isRecord(stats)) return false
    if (typeof stats.phraseId !== 'string') return false
    if (!isFiniteNumber(stats.seen) || (stats.seen as number) < 0) return false
    if (!isFiniteNumber(stats.lastSeenAt) || (stats.lastSeenAt as number) < 0) return false
  }

  return true
}

export function isValidSettings(value: unknown): value is Settings {
  if (!isRecord(value)) return false
  if (typeof value.locale !== 'string' || !LOCALES.includes(value.locale as Locale)) return false
  if (typeof value.theme !== 'string' || !THEMES.includes(value.theme as Theme)) return false
  for (const field of ['showKeyboard', 'showLatinKeys', 'showHarakat', 'audioEnabled']) {
    if (typeof value[field] !== 'boolean') return false
  }
  return true
}

export function loadProgress(): Progress {
  const parsed = readJson(PROGRESS_KEY)
  return isValidProgress(parsed) ? parsed : emptyProgress()
}

export function saveProgress(progress: Progress): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, lastSavedAt: Date.now() }))
  } catch {
    // Quota or privacy mode: lessons still work in memory.
  }
}

export function resetProgress(): Progress {
  const fresh = emptyProgress()
  saveProgress(fresh)
  return fresh
}

export function loadSettings(): Settings {
  const parsed = readJson(SETTINGS_KEY)
  const locale = loadLocale()
  if (isValidSettings(parsed)) return { ...parsed, locale }
  return { ...DEFAULT_SETTINGS, locale }
}

export function saveSettings(settings: Settings): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage failures; settings remain in memory.
  }
}

export function loadLocale(): Locale {
  try {
    const stored = storage()?.getItem(LOCALE_KEY)
    if (stored === 'id' || stored === 'en') return stored
  } catch {
    // Blocked storage or privacy mode: fall back to the default locale.
  }
  return DEFAULT_SETTINGS.locale
}

export function saveLocale(locale: Locale): void {
  try {
    storage()?.setItem(LOCALE_KEY, locale)
  } catch {
    // Locale remains applied in memory even if persistence is blocked.
  }
}
