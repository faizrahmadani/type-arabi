import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_SETTINGS,
  isValidProgress,
  isValidSettings,
  loadLocale,
  loadProgress,
  loadSettings,
  PROGRESS_KEY,
  resetProgress,
  saveLocale,
  saveProgress,
  saveSettings,
} from '@/domain/storage'
import { applyKeyUpdate, emptyProgress } from '@/domain/stats'

describe('localStorage persistence', () => {
  it('round-trips a valid progress object', () => {
    let progress = emptyProgress(100)
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: true, dtMs: 800, at: 200 })
    saveProgress(progress)
    const loaded = loadProgress()
    expect(loaded.keys['ar:ب']?.seen).toBe(1)
    expect(loaded.createdAt).toBe(100)
  })

  it('falls back to empty progress for corrupt JSON', () => {
    localStorage.setItem(PROGRESS_KEY, '{not json')
    const loaded = loadProgress()
    expect(loaded.keys).toEqual({})
    expect(loaded.version).toBe(1)
  })

  it('falls back when the stored shape is invalid', () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 99, keys: [] }))
    expect(loadProgress().keys).toEqual({})
    expect(
      isValidProgress({
        version: 1,
        keys: {},
        phrases: {},
        lessonCount: 0,
        createdAt: 1,
        lastSavedAt: 1,
      }),
    ).toBe(true)
    expect(
      isValidProgress({
        version: 1,
        keys: { a: { keyId: 'a', seen: 1, correct: 2, incorrect: 0 } },
        phrases: {},
        lessonCount: 0,
        createdAt: 1,
        lastSavedAt: 1,
      }),
    ).toBe(false)
  })

  it('reset replaces stored data and settings fall back safely', () => {
    saveSettings({ ...DEFAULT_SETTINGS, theme: 'night' })
    expect(loadSettings().theme).toBe('night')

    localStorage.setItem('type-arabi.settings.v1', JSON.stringify({ theme: 'unknown' }))
    const settings = loadSettings()
    expect(settings.theme).toBe('naskh')
    expect(settings.locale).toBe('id')

    resetProgress()
    expect(loadProgress().lessonCount).toBe(0)
  })

  it('validates settings strictly', () => {
    expect(isValidSettings(DEFAULT_SETTINGS)).toBe(true)
    expect(isValidSettings({ ...DEFAULT_SETTINGS, theme: 'neon' })).toBe(false)
    expect(isValidSettings({ ...DEFAULT_SETTINGS, showKeyboard: 'yes' })).toBe(false)
  })

  it('degrades in memory when storage access throws', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(() => loadLocale()).not.toThrow()
    expect(loadLocale()).toBe('id')
    getItem.mockRestore()

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError')
    })
    expect(() => saveLocale('en')).not.toThrow()
    setItem.mockRestore()
  })
})
