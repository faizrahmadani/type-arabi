import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', () => {
  const overlayOpen = ref(false)

  function openOverlay(): void {
    overlayOpen.value = true
  }

  function closeOverlay(): void {
    overlayOpen.value = false
  }

  return { overlayOpen, openOverlay, closeOverlay }
})
