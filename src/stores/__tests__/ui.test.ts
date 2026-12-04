import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUiStore } from '@/stores/ui'

describe('ui store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('tracks the settings overlay so the lesson can pause input', () => {
    const store = useUiStore()
    expect(store.overlayOpen).toBe(false)
    store.openOverlay()
    expect(store.overlayOpen).toBe(true)
    store.closeOverlay()
    expect(store.overlayOpen).toBe(false)
  })
})
