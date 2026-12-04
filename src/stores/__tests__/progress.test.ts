import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useProgressStore } from '@/stores/progress'

describe('progress store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('records key statistics and persists them', () => {
    const store = useProgressStore()
    store.recordKey('ar:ب', true, null)
    store.recordKey('ar:ب', true, 900)
    expect(store.progress.keys['ar:ب']?.seen).toBe(2)
    expect(store.learnedKeys).toBe(1)
    expect(store.accuracy).toBe(1)
  })

  it('tracks phrases and lessons, then resets', () => {
    const store = useProgressStore()
    store.completePhrase('ar-0001')
    store.completeLesson()
    expect(store.seenPhrases).toBe(1)
    expect(store.lessonCount).toBe(1)
    store.reset()
    expect(store.seenPhrases).toBe(0)
    expect(store.lessonCount).toBe(0)
  })

  it('computes CPM through the store boundary', () => {
    const store = useProgressStore()
    expect(store.sessionCpm(120, 60_000)).toBe(120)
    expect(store.sessionCpm(0, 0)).toBe(0)
  })
})
