<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ArabicPrompt from '@/components/ArabicPrompt.vue'
import VirtualKeyboard from '@/components/VirtualKeyboard.vue'
import { PHRASES } from '@/domain/content'
import { getKey, KEY_ORDER, resolvePress } from '@/domain/layout'
import { planLesson } from '@/domain/lesson'
import type { Exercise, Lesson } from '@/domain/types'
import { TypingSession } from '@/domain/typing'
import { accuracyOf, getKeyStats, isMastered } from '@/domain/stats'
import { track } from '@/lib/analytics'
import { useProgressStore } from '@/stores/progress'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'

const { t } = useI18n()
const progressStore = useProgressStore()
const settingsStore = useSettingsStore()
const uiStore = useUiStore()

const lesson = ref<Lesson | null>(null)
const exerciseIndex = ref(0)
const session = ref<TypingSession | null>(null)
const finished = ref(false)
const errorMessage = ref('')
const typedCount = ref(0)
const nextKeyId = ref<string | null>(null)
const audioUnavailable = ref(false)
const isSmallScreen = ref(false)
const showSettings = ref(false)
const isAdvancing = ref(false)
let advanceTimer: number | null = null

const totals = ref({ correct: 0, wrong: 0, characters: 0 })
const lessonStartedAt = ref(Date.now())

const currentExercise = computed<Exercise | null>(
  () => lesson.value?.exercises[exerciseIndex.value] ?? null,
)

const targetKeyIds = computed(() => {
  const exercise = currentExercise.value
  if (!exercise) return []
  if (exercise.type === 'word' || exercise.type === 'phrase') return exercise.phrase.keys
  if (exercise.keyId === 'ar:لا') return ['ar:ل', 'ar:ا']
  return [exercise.keyId]
})

const instruction = computed(() => {
  const exercise = currentExercise.value
  if (!exercise) return ''
  switch (exercise.type) {
    case 'key':
      return t('lesson.keyInstruction')
    case 'form':
      return t('lesson.formInstruction', { form: t(`lesson.forms.${exercise.form}`) })
    case 'word':
      return t('lesson.wordInstruction')
    case 'phrase':
      return t('lesson.phraseInstruction')
    case 'revision':
      return t('lesson.revisionInstruction')
    default:
      return ''
  }
})

const promptText = computed(() => {
  const exercise = currentExercise.value
  if (!exercise) return ''
  if (exercise.type === 'word' || exercise.type === 'phrase') return exercise.phrase.arabic
  const key = getKey(exercise.keyId)
  if (!key) return ''
  if (exercise.type === 'form') return key.forms[exercise.form] ?? key.char
  return key.char
})

const transliteration = computed(() => {
  const exercise = currentExercise.value
  return exercise?.type === 'word' || exercise?.type === 'phrase'
    ? exercise.phrase.transliteration
    : ''
})

const translation = computed(() => {
  const exercise = currentExercise.value
  return exercise?.type === 'word' || exercise?.type === 'phrase'
    ? exercise.phrase.translation[settingsStore.settings.locale]
    : ''
})

const canPlayAudio = computed(
  () =>
    (currentExercise.value?.type === 'word' || currentExercise.value?.type === 'phrase') &&
    settingsStore.settings.audioEnabled &&
    !audioUnavailable.value,
)

const progressPercent = computed(() => {
  if (targetKeyIds.value.length === 0) return 0
  return Math.round((typedCount.value / targetKeyIds.value.length) * 100)
})

const learnedKeyIds = computed(() => Object.keys(progressStore.progress.keys))

const sessionAccuracy = computed(() => {
  const total = totals.value.correct + totals.value.wrong
  return total === 0 ? 0 : Math.round((totals.value.correct / total) * 100)
})

const sessionCpm = computed(() =>
  progressStore.sessionCpm(totals.value.characters, Date.now() - lessonStartedAt.value),
)

const newKeyChars = computed(() =>
  (lesson.value?.newKeys ?? []).map((keyId) => getKey(keyId)?.char ?? keyId).join(' '),
)

/**
 * Highlight the physical B macro when the next two logical keys are ل + ا.
 * Pressing G then H is still accepted; the virtual keyboard teaches the macro.
 */
const keyboardNextKeyId = computed(() => {
  if (nextKeyId.value === 'ar:ل' && targetKeyIds.value[typedCount.value + 1] === 'ar:ا') {
    return 'ar:لا'
  }
  return nextKeyId.value
})

function syncSession(): void {
  typedCount.value = session.value?.position ?? 0
  nextKeyId.value = session.value?.nextKeyId ?? null
}

function startLesson(): void {
  clearAdvanceTimer()
  lesson.value = planLesson(progressStore.progress, PHRASES, { now: Date.now() })
  exerciseIndex.value = 0
  finished.value = false
  totals.value = { correct: 0, wrong: 0, characters: 0 }
  lessonStartedAt.value = Date.now()
  audioUnavailable.value = false
  initExercise()
  track('lesson_start', {
    lessonKind: lesson.value.kind,
    knownKeys: progressStore.learnedKeys,
  })
}

function clearAdvanceTimer(): void {
  if (advanceTimer !== null) {
    window.clearTimeout(advanceTimer)
    advanceTimer = null
  }
}

function initExercise(): void {
  errorMessage.value = ''
  audioUnavailable.value = false
  isAdvancing.value = false
  session.value = new TypingSession(targetKeyIds.value, Date.now())
  syncSession()
}

function onKeydown(event: KeyboardEvent): void {
  if (
    isSmallScreen.value ||
    finished.value ||
    isAdvancing.value ||
    showSettings.value ||
    uiStore.overlayOpen ||
    !session.value
  )
    return
  if (event.ctrlKey || event.altKey || event.metaKey) return
  if (event.repeat && event.key !== 'Backspace') return
  if (event.key === 'Shift' || event.key === 'CapsLock' || event.key === 'Tab') return

  if (event.key === 'Backspace') {
    event.preventDefault()
    session.value.backspace()
    errorMessage.value = ''
    syncSession()
    return
  }

  const press = resolvePress(event.key, event.code, event.shiftKey)
  if (!press) return
  event.preventDefault()

  const outcome = session.value.press(press.logicalIds)
  const typedEvent = session.value.events.at(-1)

  if (outcome === 'wrong') {
    const expected = session.value.error?.expected
    if (expected && expected !== 'space') progressStore.recordKey(expected, false, null)
    totals.value.wrong += 1
    errorMessage.value = t('lesson.wrong')
    track('key_error', {
      expected,
      actual: session.value.error?.actual,
      exerciseType: currentExercise.value?.type,
    })
    syncSession()
    return
  }

  if (outcome === 'correct' || outcome === 'complete') {
    errorMessage.value = ''
    press.logicalIds.forEach((keyId, index) => {
      if (keyId === 'space') return
      progressStore.recordKey(keyId, true, index === 0 ? (typedEvent?.dtMs ?? null) : null)
      track('key_correct', { keyId, dt: typedEvent?.dtMs ?? null })
    })
    if (press.primaryId === 'ar:لا') progressStore.recordKey('ar:لا', true, null)
    totals.value.correct += 1
    syncSession()
    if (outcome === 'complete') finishExercise()
  }
}

function finishExercise(): void {
  const exercise = currentExercise.value
  if (!exercise || !session.value) return

  isAdvancing.value = true
  if (exercise.type === 'word' || exercise.type === 'phrase') {
    progressStore.completePhrase(exercise.phrase.id)
    track('phrase_complete', {
      phraseId: exercise.phrase.id,
      cpm: session.value.cpm,
      accuracy: Math.round(session.value.accuracy * 100),
    })
  }
  if (
    (exercise.type === 'key' || exercise.type === 'revision') &&
    (lesson.value?.newKeys.includes(exercise.keyId) ?? false)
  ) {
    track('key_introduced', { keyId: exercise.keyId })
  }

  totals.value.characters += session.value.charactersTyped
  advanceTimer = window.setTimeout(() => {
    advanceTimer = null
    if (exerciseIndex.value + 1 >= (lesson.value?.exercises.length ?? 0)) {
      finishLesson()
    } else {
      exerciseIndex.value += 1
      initExercise()
    }
  }, 250)
}

function finishLesson(): void {
  finished.value = true
  progressStore.completeLesson()
  track('lesson_complete', {
    exercises: lesson.value?.exercises.length ?? 0,
    accuracy: sessionAccuracy.value,
    durationMs: Date.now() - lessonStartedAt.value,
  })
}

function playAudio(): void {
  const exercise = currentExercise.value
  if (!exercise || (exercise.type !== 'word' && exercise.type !== 'phrase')) return
  const audio = new Audio(`/${exercise.phrase.audio}`)
  audio.addEventListener('error', () => {
    audioUnavailable.value = true
  })
  void audio.play().then(
    () => track('audio_play', { phraseId: exercise.phrase.id, success: true }),
    () => {
      audioUnavailable.value = true
      track('audio_play', { phraseId: exercise.phrase.id, success: false })
    },
  )
}

function handleResize(): void {
  const wasSmall = isSmallScreen.value
  isSmallScreen.value =
    window.innerWidth < 1024 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
  if (wasSmall && !isSmallScreen.value && !lesson.value) startLesson()
}

onMounted(() => {
  handleResize()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', handleResize)
  if (!isSmallScreen.value) startLesson()
})

onUnmounted(() => {
  clearAdvanceTimer()
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', handleResize)
})

function keyStatsFor(keyId: string) {
  return getKeyStats(progressStore.progress, keyId)
}

function keyAccuracy(keyId: string): number {
  return Math.round(accuracyOf(keyStatsFor(keyId)) * 100)
}

function keyMastered(keyId: string): boolean {
  return isMastered(keyStatsFor(keyId))
}
</script>

<template>
  <div v-if="isSmallScreen" class="section section--narrow">
    <h1>{{ t('mobile.title') }}</h1>
    <p>{{ t('mobile.body') }}</p>
    <p class="muted">{{ t('mobile.hint') }}</p>
    <RouterLink
      :to="settingsStore.settings.locale === 'en' ? '/en' : '/'"
      class="button button--primary"
    >
      {{ t('mobile.back') }}
    </RouterLink>
  </div>

  <div v-else class="lesson">
    <header class="lesson__header">
      <div class="lesson__progress-text">
        <span v-if="lesson">{{
          t('lesson.progress', { current: exerciseIndex + 1, total: lesson.exercises.length })
        }}</span>
      </div>
      <div class="lesson__header-actions">
        <button
          type="button"
          class="icon-button"
          :aria-label="t('lesson.audio')"
          :disabled="!canPlayAudio"
          @click="playAudio"
        >
          🔊
        </button>
        <button
          type="button"
          class="icon-button"
          :aria-label="t('nav.settings')"
          @click="showSettings = !showSettings"
        >
          ⚙
        </button>
        <RouterLink
          :to="settingsStore.settings.locale === 'en' ? '/en' : '/'"
          class="button button--ghost"
        >
          {{ t('lesson.exit') }}
        </RouterLink>
      </div>
    </header>

    <div class="lesson__body">
      <aside class="lesson__sidebar" :aria-label="t('lesson.sidebarTitle')">
        <h2>{{ t('lesson.sidebarTitle') }}</h2>
        <dl>
          <div>
            <dt>{{ t('lesson.learnedKeys') }}</dt>
            <dd>{{ progressStore.learnedKeys }} / {{ KEY_ORDER.length }}</dd>
          </div>
          <div>
            <dt>{{ t('lesson.seenPhrases') }}</dt>
            <dd>{{ progressStore.seenPhrases }} / {{ progressStore.totalPhrases }}</dd>
          </div>
          <div>
            <dt>{{ t('lesson.lessons') }}</dt>
            <dd>{{ progressStore.lessonCount }}</dd>
          </div>
          <div>
            <dt>{{ t('lesson.overallAccuracy') }}</dt>
            <dd>{{ Math.round(progressStore.accuracy * 100) }}%</dd>
          </div>
        </dl>
        <div class="key-stat-list">
          <p v-for="keyId in learnedKeyIds.slice(0, 8)" :key="keyId" class="key-stat">
            <span class="arabic-inline" lang="ar">{{ getKey(keyId)?.char }}</span>
            <span>{{ keyAccuracy(keyId) }}%</span>
            <span v-if="keyMastered(keyId)" class="badge">{{ t('lesson.correct') }}</span>
          </p>
        </div>
      </aside>

      <main class="lesson__main">
        <template v-if="!finished">
          <div class="prompt-area">
            <ArabicPrompt
              :text="promptText"
              :transliteration="transliteration"
              :translation="translation"
              :show-harakat="settingsStore.settings.showHarakat"
              :error="errorMessage !== ''"
              :label="instruction"
            />
            <div
              class="prompt-progress"
              role="progressbar"
              :aria-valuenow="progressPercent"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span :style="{ width: `${progressPercent}%` }"></span>
            </div>
            <p class="sr-only" aria-live="polite">
              {{ t('lesson.targetLabel') }}: {{ promptText }}
            </p>
            <p v-if="errorMessage" class="error-message" aria-live="assertive">
              {{ errorMessage }} <span class="muted">{{ t('lesson.backspaceHint') }}</span>
            </p>
            <p v-if="audioUnavailable" class="muted" aria-live="polite">
              {{ t('lesson.audioUnavailable') }}
            </p>
          </div>

          <VirtualKeyboard
            v-if="settingsStore.settings.showKeyboard"
            :next-key-id="keyboardNextKeyId"
            :learned="learnedKeyIds"
            :show-latin="settingsStore.settings.showLatinKeys"
          />
        </template>

        <section v-else class="lesson-summary" aria-live="polite">
          <p class="eyebrow">{{ t('lesson.completeTitle') }}</p>
          <h1>{{ t('lesson.completeBody') }}</h1>
          <dl class="summary-grid">
            <div>
              <dt>{{ t('lesson.summaryAccuracy') }}</dt>
              <dd>{{ sessionAccuracy }}%</dd>
            </div>
            <div>
              <dt>{{ t('lesson.summaryCpm') }}</dt>
              <dd>{{ sessionCpm }}</dd>
            </div>
            <div v-if="newKeyChars">
              <dt>{{ t('lesson.summaryNewKeys') }}</dt>
              <dd class="arabic-inline" lang="ar">{{ newKeyChars }}</dd>
            </div>
          </dl>
          <button type="button" class="button button--primary button--large" @click="startLesson">
            {{ t('lesson.nextLesson') }}
          </button>
        </section>
      </main>
    </div>

    <div v-if="showSettings" class="lesson-settings-inline">
      <p class="muted">{{ t('lesson.settingsTitle') }}</p>
      <label class="toggle-row">
        <span>{{ t('settings.showKeyboard') }}</span>
        <input
          type="checkbox"
          :checked="settingsStore.settings.showKeyboard"
          @change="settingsStore.toggle('showKeyboard')"
        />
      </label>
      <label class="toggle-row">
        <span>{{ t('settings.showHarakat') }}</span>
        <input
          type="checkbox"
          :checked="settingsStore.settings.showHarakat"
          @change="settingsStore.toggle('showHarakat')"
        />
      </label>
    </div>
  </div>
</template>
