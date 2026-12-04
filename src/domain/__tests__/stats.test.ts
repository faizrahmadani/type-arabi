import { describe, expect, it } from 'vitest'
import {
  TARGET_MS,
  TIMING_CAP_MS,
  accuracyOf,
  applyKeyUpdate,
  applyPhraseComplete,
  avgTimeOf,
  cpm,
  emptyProgress,
  isMastered,
  isWeak,
  masteryOf,
  overallAccuracy,
  speedFactor,
} from '@/domain/stats'

describe('key statistics', () => {
  it('records correct and incorrect presses without exceeding seen', () => {
    let progress = emptyProgress(0)
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: true, dtMs: null, at: 1 })
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: false, dtMs: null, at: 2 })
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: true, dtMs: 500, at: 3 })
    const stats = progress.keys['ar:ب']
    expect(stats).toMatchObject({
      seen: 3,
      correct: 2,
      incorrect: 1,
      timedCount: 1,
      totalTimeMs: 500,
    })
    expect(accuracyOf(stats!)).toBeCloseTo(2 / 3)
    expect(avgTimeOf(stats!)).toBe(500)
  })

  it('does not time the first press and caps long gaps', () => {
    let progress = emptyProgress(0)
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: true, dtMs: null })
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: true, dtMs: 15_000 })
    const stats = progress.keys['ar:ب']!
    expect(stats.timedCount).toBe(1)
    expect(stats.totalTimeMs).toBe(TIMING_CAP_MS)
  })

  it('computes mastery within [0, 1] and thresholds', () => {
    const perfect = {
      keyId: 'ar:ب',
      seen: 3,
      correct: 3,
      incorrect: 0,
      totalTimeMs: TARGET_MS * 3,
      timedCount: 3,
      lastSeenAt: 1,
    }
    expect(masteryOf(perfect)).toBeGreaterThan(0.9)
    expect(isMastered(perfect)).toBe(true)
    expect(isWeak(perfect)).toBe(false)
    expect(masteryOf({ ...perfect, correct: 0, totalTimeMs: 0, timedCount: 0 })).toBe(0)
    expect(speedFactor(0)).toBe(0)
    expect(speedFactor(TARGET_MS)).toBe(1)
    expect(speedFactor(TARGET_MS * 2)).toBe(0)
  })

  it('flags weak keys below 85% or slower than 2s', () => {
    expect(
      isWeak({
        keyId: 'ar:ب',
        seen: 10,
        correct: 8,
        incorrect: 2,
        totalTimeMs: 0,
        timedCount: 0,
        lastSeenAt: 1,
      }),
    ).toBe(true)
    expect(
      isWeak({
        keyId: 'ar:ب',
        seen: 10,
        correct: 10,
        incorrect: 0,
        totalTimeMs: 10 * 2500,
        timedCount: 10,
        lastSeenAt: 1,
      }),
    ).toBe(true)
    expect(
      isWeak({
        keyId: 'ar:ب',
        seen: 0,
        correct: 0,
        incorrect: 0,
        totalTimeMs: 0,
        timedCount: 0,
        lastSeenAt: 0,
      }),
    ).toBe(false)
  })

  it('aggregates accuracy, phrase progress, and CPM without NaN', () => {
    let progress = emptyProgress(0)
    progress = applyKeyUpdate(progress, { keyId: 'ar:ب', correct: true, dtMs: null })
    progress = applyKeyUpdate(progress, { keyId: 'ar:ا', correct: false, dtMs: null })
    progress = applyPhraseComplete(progress, 'ar-0001', 10)
    expect(overallAccuracy(progress)).toBe(0.5)
    expect(progress.phrases['ar-0001']?.seen).toBe(1)
    expect(progress.lessonCount).toBe(0)
    expect(overallAccuracy(emptyProgress(0))).toBe(0)
    expect(cpm(0, 1000)).toBe(0)
    expect(cpm(60, 0)).toBe(0)
    expect(cpm(120, 60_000)).toBe(120)
  })

  it('merges independent phrase stats', () => {
    let progress = emptyProgress(0)
    progress = applyPhraseComplete(progress, 'ar-0001', 10)
    progress = applyPhraseComplete(progress, 'ar-0001', 20)
    expect(progress.phrases['ar-0001']).toEqual({ phraseId: 'ar-0001', seen: 2, lastSeenAt: 20 })
  })
})
