import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { PHRASES } from '@/domain/content'
import {
  applyKeyUpdate,
  applyPhraseComplete,
  cpm as cpmOf,
  emptyProgress,
  isMastered,
  learnedKeyCount,
  overallAccuracy,
} from '@/domain/stats'
import { loadProgress, resetProgress as resetStoredProgress, saveProgress } from '@/domain/storage'
import type { Progress } from '@/domain/types'

export const useProgressStore = defineStore('progress', () => {
  const progress = ref<Progress>(loadProgress())

  const learnedKeys = computed(() => learnedKeyCount(progress.value))
  const masteredKeys = computed(() => Object.values(progress.value.keys).filter(isMastered).length)
  const accuracy = computed(() => overallAccuracy(progress.value))
  const seenPhrases = computed(
    () => Object.values(progress.value.phrases).filter((stats) => stats.seen > 0).length,
  )
  const totalPhrases = computed(() => PHRASES.length)
  const lessonCount = computed(() => progress.value.lessonCount)

  function persist(): void {
    saveProgress(progress.value)
  }

  function recordKey(keyId: string, correct: boolean, dtMs: number | null): void {
    progress.value = applyKeyUpdate(progress.value, { keyId, correct, dtMs })
    persist()
  }

  function completePhrase(phraseId: string): void {
    progress.value = applyPhraseComplete(progress.value, phraseId)
    persist()
  }

  function completeLesson(): void {
    progress.value = {
      ...progress.value,
      lessonCount: progress.value.lessonCount + 1,
      lastSavedAt: Date.now(),
    }
    persist()
  }

  function reset(): void {
    progress.value = resetStoredProgress()
  }

  function reload(): void {
    progress.value = loadProgress()
  }

  function sessionCpm(characters: number, durationMs: number): number {
    return cpmOf(characters, durationMs)
  }

  function replace(next: Progress): void {
    progress.value = next
    persist()
  }

  // Keep a stable starting point when storage is unavailable.
  if (!progress.value) progress.value = emptyProgress()

  return {
    progress,
    learnedKeys,
    masteredKeys,
    accuracy,
    seenPhrases,
    totalPhrases,
    lessonCount,
    recordKey,
    completePhrase,
    completeLesson,
    reset,
    reload,
    sessionCpm,
    replace,
  }
})
