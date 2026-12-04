import type { KeyStats, PhraseStats, Progress } from './types'

export const PROGRESS_VERSION = 1
export const TARGET_MS = 1200
export const TIMING_CAP_MS = 10_000
export const MASTERED_MIN_SEEN = 3
export const MASTERED_MIN_ACCURACY = 0.9
export const WEAK_ACCURACY = 0.85
export const WEAK_MAX_AVG_MS = 2000

export function nowMs(): number {
  return Date.now()
}

export function emptyProgress(now = nowMs()): Progress {
  return {
    version: PROGRESS_VERSION,
    keys: {},
    phrases: {},
    lessonCount: 0,
    createdAt: now,
    lastSavedAt: now,
  }
}

export function emptyKeyStats(keyId: string): KeyStats {
  return {
    keyId,
    seen: 0,
    correct: 0,
    incorrect: 0,
    totalTimeMs: 0,
    timedCount: 0,
    lastSeenAt: 0,
  }
}

export function getKeyStats(progress: Progress, keyId: string): KeyStats {
  return progress.keys[keyId] ?? emptyKeyStats(keyId)
}

export function accuracyOf(stats: KeyStats): number {
  return stats.seen === 0 ? 0 : stats.correct / stats.seen
}

export function avgTimeOf(stats: KeyStats): number {
  return stats.timedCount === 0 ? 0 : stats.totalTimeMs / stats.timedCount
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function speedFactor(avgTimeMs: number): number {
  if (avgTimeMs <= 0) return 0
  return clamp(1 - (avgTimeMs - TARGET_MS) / TARGET_MS, 0, 1)
}

export function masteryOf(stats: KeyStats): number {
  const speed = stats.timedCount === 0 ? 0 : speedFactor(avgTimeOf(stats))
  return 0.7 * accuracyOf(stats) + 0.3 * speed
}

export function isMastered(stats: KeyStats): boolean {
  return stats.seen >= MASTERED_MIN_SEEN && accuracyOf(stats) >= MASTERED_MIN_ACCURACY
}

export function isWeak(stats: KeyStats): boolean {
  if (stats.seen === 0) return false
  return accuracyOf(stats) < WEAK_ACCURACY || avgTimeOf(stats) > WEAK_MAX_AVG_MS
}

export interface KeyUpdate {
  keyId: string
  correct: boolean
  /** Milliseconds since the previous keystroke. null on the first key of a session. */
  dtMs: number | null
  at?: number
}

export function applyKeyUpdate(progress: Progress, update: KeyUpdate): Progress {
  const at = update.at ?? nowMs()
  const current = getKeyStats(progress, update.keyId)
  const next: KeyStats = {
    ...current,
    seen: current.seen + 1,
    correct: current.correct + (update.correct ? 1 : 0),
    incorrect: current.incorrect + (update.correct ? 0 : 1),
    lastSeenAt: at,
  }

  if (update.correct && update.dtMs !== null && update.dtMs >= 0) {
    next.timedCount += 1
    next.totalTimeMs += Math.min(update.dtMs, TIMING_CAP_MS)
  }

  return {
    ...progress,
    keys: { ...progress.keys, [update.keyId]: next },
    lastSavedAt: at,
  }
}

export function applyPhraseComplete(progress: Progress, phraseId: string, at = nowMs()): Progress {
  const current: PhraseStats = progress.phrases[phraseId] ?? {
    phraseId,
    seen: 0,
    lastSeenAt: 0,
  }
  return {
    ...progress,
    phrases: {
      ...progress.phrases,
      [phraseId]: { ...current, seen: current.seen + 1, lastSeenAt: at },
    },
    lastSavedAt: at,
  }
}

export function overallAccuracy(progress: Progress): number {
  const values = Object.values(progress.keys)
  const seen = values.reduce((sum, key) => sum + key.seen, 0)
  if (seen === 0) return 0
  const correct = values.reduce((sum, key) => sum + key.correct, 0)
  return correct / seen
}

export function cpm(characters: number, durationMs: number): number {
  if (characters <= 0 || durationMs <= 0) return 0
  return Math.round((characters / durationMs) * 60_000)
}

export function learnedKeyCount(progress: Progress): number {
  return Object.values(progress.keys).filter((stats) => stats.seen > 0).length
}

export function masteredKeyCount(progress: Progress): number {
  return Object.values(progress.keys).filter(isMastered).length
}
