import { KEY_ORDER, SPACE_KEY_ID, getKey } from './layout'
import { accuracyOf, getKeyStats, isMastered, isWeak, MASTERED_MIN_SEEN } from './stats'
import type { Exercise, FormName, Lesson, Phrase, Progress } from './types'

export type LessonMode = 'regular' | 'revision'

export interface PlanLessonOptions {
  mode?: LessonMode
  targetExercises?: number
  /** Injectable for deterministic tests. Returns [0, 1). */
  rng?: () => number
  now?: number
  cooldownMs?: number
}

const DEFAULT_EXERCISES = 12
const MIN_EXERCISES = 8
const MAX_EXERCISES = 14

export function introducedKeyIds(progress: Progress): string[] {
  return KEY_ORDER.filter((keyId) => getKeyStats(progress, keyId).seen > 0)
}

export function knownKeyIds(progress: Progress): string[] {
  return KEY_ORDER.filter((keyId) => isMastered(getKeyStats(progress, keyId)))
}

export function weakKeyIds(progress: Progress): string[] {
  return KEY_ORDER.filter((keyId) => isWeak(getKeyStats(progress, keyId)))
}

export function nextNewKeyIds(progress: Progress, count = 2): string[] {
  const introduced = introducedKeyIds(progress)
  // The lam-alef macro does not advance the introduction stage; it is taught
  // after the first stage but must not cause م/ي to be skipped.
  const highest = introduced
    .filter((keyId) => keyId !== 'ar:لا')
    .reduce((max, keyId) => Math.max(max, KEY_ORDER.indexOf(keyId)), -1)
  return KEY_ORDER.slice(highest + 1, highest + 1 + count)
}

function letterKeys(phrase: Phrase): string[] {
  return phrase.keys.filter((keyId) => keyId !== SPACE_KEY_ID)
}

function isPlayable(phrase: Phrase, pool: Set<string>): boolean {
  return letterKeys(phrase).every((keyId) => pool.has(keyId))
}

function weightedSample<T>(items: T[], weights: number[], count: number, rng: () => number): T[] {
  const remaining = items.map((item, index) => ({ item, weight: Math.max(0, weights[index] ?? 0) }))
  const picked: T[] = []

  while (picked.length < count && remaining.length > 0) {
    const total = remaining.reduce((sum, entry) => sum + entry.weight, 0)
    if (total <= 0) {
      const fallbackIndex = Math.floor(rng() * remaining.length)
      const [entry] = remaining.splice(fallbackIndex, 1)
      if (entry) picked.push(entry.item)
      continue
    }

    let ticket = rng() * total
    let chosen = remaining.length - 1
    for (let index = 0; index < remaining.length; index += 1) {
      ticket -= remaining[index]?.weight ?? 0
      if (ticket <= 0) {
        chosen = index
        break
      }
    }
    const [entry] = remaining.splice(chosen, 1)
    if (entry) picked.push(entry.item)
  }

  return picked
}

function scorePhrase(phrase: Phrase, progress: Progress, weak: Set<string>, now: number): number {
  const keys = letterKeys(phrase)
  const weakCoverage =
    keys.length === 0 ? 0 : keys.filter((keyId) => weak.has(keyId)).length / keys.length
  const stats = progress.phrases[phrase.id]
  const frequencyScore = 1 / (1 + (stats?.seen ?? 0))
  const noveltyScore = stats?.lastSeenAt
    ? Math.min(1, (now - stats.lastSeenAt) / (7 * 24 * 60 * 60 * 1000))
    : 1
  const lengthFit = Math.max(0, 1 - Math.abs(phrase.wordCount - 2) / 4)
  return 0.45 * weakCoverage + 0.25 * frequencyScore + 0.2 * noveltyScore + 0.1 * lengthFit
}

function formFor(keyId: string): FormName {
  const forms = getKey(keyId)?.forms
  if (forms?.initial) return 'initial'
  if (forms?.medial) return 'medial'
  if (forms?.final) return 'final'
  return 'isolated'
}

function phraseExercise(phrase: Phrase): Exercise {
  return phrase.wordCount <= 1 ? { type: 'word', phrase } : { type: 'phrase', phrase }
}

/**
 * Plan one lesson. Guarantees:
 * - only letters in the known + newly introduced pool are used;
 * - at most two new keys, only at the start of a lesson;
 * - no phrase repeats inside a lesson;
 * - at least 8 exercises, with new keys appearing at least twice;
 * - weak keys are drilled and boosted in phrase scoring.
 */
export function planLesson(
  progress: Progress,
  phrases: readonly Phrase[],
  options: PlanLessonOptions = {},
): Lesson {
  const mode = options.mode ?? 'regular'
  const target = Math.min(
    MAX_EXERCISES,
    Math.max(MIN_EXERCISES, options.targetExercises ?? DEFAULT_EXERCISES),
  )
  const rng = options.rng ?? Math.random
  const now = options.now ?? Date.now()
  const cooldownMs = options.cooldownMs ?? 0

  const known = knownKeyIds(progress)
  const weak = weakKeyIds(progress)
  const introduced = introducedKeyIds(progress)
  const noKnownYet = known.length === 0 && introduced.length === 0
  // The physical lam-alef macro is only recorded when the learner uses B; a
  // learner who types ل + ا separately must not be counted in the gate.
  const gateKeys = introduced.filter((keyId) => keyId !== 'ar:لا')
  // Progression is gated on exposure with a minimal success floor, not on
  // mastery or speed. A beginner who is still slow or made a mistake keeps
  // drilling weak keys in the same lesson, but must not be trapped in an
  // endless revision loop. The floor prevents pure guesswork (wrong presses
  // also raise `seen`) from opening the next stage.
  const introducedSeenEnough = gateKeys.every((keyId) => {
    const stats = getKeyStats(progress, keyId)
    return stats.seen >= MASTERED_MIN_SEEN && accuracyOf(stats) >= 0.5
  })

  let newKeys: string[] = []
  if (mode !== 'revision' && (noKnownYet || introducedSeenEnough)) {
    newKeys = nextNewKeyIds(progress, 2)
  }

  let pool = new Set([...known, ...weak, ...introduced, ...newKeys])
  if (pool.size === 0) {
    pool = new Set(KEY_ORDER.slice(0, 2))
    newKeys = [...pool]
  }

  const weakSet = new Set(weak)
  const candidates = phrases.filter((phrase) => {
    if (!isPlayable(phrase, pool)) return false
    const seenAt = progress.phrases[phrase.id]?.lastSeenAt ?? 0
    return seenAt === 0 || now - seenAt >= cooldownMs
  })

  const scored = candidates.map((phrase) => ({
    phrase,
    score: scorePhrase(phrase, progress, weakSet, now),
  }))
  const ranked = [...scored].sort((a, b) => b.score - a.score)
  const selected = weightedSample(
    ranked.map((entry) => entry.phrase),
    ranked.map((entry) => entry.score),
    target,
    rng,
  )

  const exercises: Exercise[] = []

  // Every introduced but unmastered key needs enough appearances to reach
  // seen >= 3, even when no playable phrase contains it yet. This prevents a
  // partially introduced key (e.g. ب before ت/ن) from deadlocking progression.
  const practiceKeys = [
    ...new Set([
      ...newKeys,
      ...introduced.filter((keyId) => !isMastered(getKeyStats(progress, keyId))),
    ]),
  ]
  practiceKeys.sort((a, b) => getKeyStats(progress, b).seen - getKeyStats(progress, a).seen)

  for (const keyId of practiceKeys) {
    const seen = getKeyStats(progress, keyId).seen
    const required = Math.max(0, 3 - seen)
    let appearances = exercises.filter((exercise) => {
      if (exercise.type === 'word' || exercise.type === 'phrase') {
        return exercise.phrase.keys.includes(keyId)
      }
      return exercise.keyId === keyId
    }).length

    while (appearances < required && exercises.length < MAX_EXERCISES) {
      exercises.push(
        appearances % 2 === 0
          ? { type: 'key', keyId }
          : { type: 'form', keyId, form: formFor(keyId) },
      )
      appearances += 1
    }
  }

  const appearancesOf = (keyId: string): number =>
    exercises.filter((exercise) => {
      if (exercise.type === 'word' || exercise.type === 'phrase') {
        return exercise.phrase.keys.includes(keyId)
      }
      return exercise.keyId === keyId
    }).length

  // Revision lessons (and lessons where the gate is closed) keep the original
  // phrase-first order: phrases naturally cover weak keys and were always
  // counted towards the three-appearance guarantee.
  const usesOriginalOrder = mode === 'revision' || newKeys.length === 0
  const weakDrillKeys = usesOriginalOrder
    ? weak
    : [...weak]
        .sort((a, b) => {
          const left = getKeyStats(progress, a)
          const right = getKeyStats(progress, b)
          return (
            left.lastSeenAt - right.lastSeenAt ||
            accuracyOf(left) - accuracyOf(right) ||
            KEY_ORDER.indexOf(a) - KEY_ORDER.indexOf(b)
          )
        })
        .slice(0, 3)

  if (usesOriginalOrder) {
    for (const phrase of selected) {
      if (exercises.length >= target) break
      exercises.push(phraseExercise(phrase))
    }
    for (let round = 1; round <= 3; round += 1) {
      for (const keyId of weakDrillKeys) {
        if (exercises.length >= MAX_EXERCISES) break
        if (appearancesOf(keyId) < round) exercises.push({ type: 'revision', keyId })
      }
    }
    if (weakDrillKeys.length > 0 && exercises.length < target) {
      exercises.push({ type: 'revision', keyId: weakDrillKeys[0] as string })
    }
  } else {
    // A regular lesson with new keys reserves phrase slots and full three
    // appearances for each affordable weak key, so the exact scenario being
    // fixed never turns into a drill-only lesson.
    const reservedPhrases = Math.min(2, selected.length)
    const affordableWeakKeys = Math.min(
      weakDrillKeys.length,
      Math.floor(Math.max(0, MAX_EXERCISES - exercises.length - reservedPhrases) / 3),
    )
    const affordableWeak = weakDrillKeys.slice(0, affordableWeakKeys)
    const addedPhraseIds = new Set<string>()

    for (const phrase of selected) {
      if (addedPhraseIds.size >= reservedPhrases) break
      exercises.push(phraseExercise(phrase))
      addedPhraseIds.add(phrase.id)
    }

    // Round-robin: every selected weak key reaches three appearances before
    // any key receives a fourth drill.
    for (let round = 1; round <= 3; round += 1) {
      for (const keyId of affordableWeak) {
        if (exercises.length >= MAX_EXERCISES) break
        if (appearancesOf(keyId) < round) exercises.push({ type: 'revision', keyId })
      }
    }

    for (const phrase of selected) {
      if (exercises.length >= target) break
      if (addedPhraseIds.has(phrase.id)) continue
      exercises.push(phraseExercise(phrase))
      addedPhraseIds.add(phrase.id)
    }

    if (affordableWeak.length > 0 && exercises.length < target) {
      exercises.push({ type: 'revision', keyId: affordableWeak[0] as string })
    }
  }

  // Fill the minimum with drills from the pool; key drills may repeat safely.
  const drillPool = [...practiceKeys, ...newKeys, ...weak, ...known]
  let cursor = 0
  while (exercises.length < MIN_EXERCISES) {
    const keyId: string = drillPool[cursor % Math.max(1, drillPool.length)] ?? 'ar:ا'
    exercises.push(
      cursor % 2 === 0 ? { type: 'key', keyId } : { type: 'form', keyId, form: formFor(keyId) },
    )
    cursor += 1
  }

  const finalExercises = exercises.slice(0, MAX_EXERCISES)
  return {
    id: `lesson-${progress.lessonCount + 1}`,
    kind: newKeys.length === 0 && weak.length > 0 ? 'revision' : 'regular',
    exercises: finalExercises,
    newKeys,
    weakKeys: weak,
    newPhrases: finalExercises.flatMap((exercise) =>
      exercise.type === 'word' || exercise.type === 'phrase' ? [exercise.phrase.id] : [],
    ),
  }
}

/** Deterministic RNG for tests. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}
