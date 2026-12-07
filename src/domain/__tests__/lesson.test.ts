import { describe, expect, it } from 'vitest'
import { PHRASES } from '@/domain/content'
import { KEY_ORDER, SPACE_KEY_ID } from '@/domain/layout'
import { mulberry32, nextNewKeyIds, planLesson } from '@/domain/lesson'
import { applyKeyUpdate, applyPhraseComplete, emptyProgress } from '@/domain/stats'
import type { Exercise, Progress } from '@/domain/types'

function progressWith(ids: readonly string[], seen = 3, correct = seen): Progress {
  let progress = emptyProgress(0)
  ids.forEach((keyId, keyIndex) => {
    for (let index = 0; index < seen; index += 1) {
      progress = applyKeyUpdate(progress, {
        keyId,
        correct: index < correct,
        dtMs: index === 0 ? null : 900,
        at: keyIndex * 10 + index,
      })
    }
  })
  return progress
}

function targetIds(exercise: Exercise): string[] {
  if (exercise.type === 'word' || exercise.type === 'phrase') return exercise.phrase.keys
  if (exercise.keyId === 'ar:لا') return ['ar:ل', 'ar:ا']
  return [exercise.keyId]
}

function allowedPool(progress: Progress, lesson: ReturnType<typeof planLesson>): Set<string> {
  return new Set([
    SPACE_KEY_ID,
    ...lesson.newKeys,
    ...lesson.weakKeys,
    ...Object.keys(progress.keys).filter((keyId) => {
      const stats = progress.keys[keyId]
      return stats ? stats.seen >= 3 && stats.correct / stats.seen >= 0.9 : false
    }),
  ])
}

describe('planLesson', () => {
  it('starts a new learner with two keys and at least eight exercises', () => {
    const progress = emptyProgress(0)
    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(1), now: 0 })
    expect(lesson.newKeys).toEqual(['ar:ا', 'ar:ل'])
    expect(lesson.kind).toBe('regular')
    expect(lesson.exercises.length).toBeGreaterThanOrEqual(8)
    expect(lesson.exercises.length).toBeLessThanOrEqual(14)

    for (const code of lesson.newKeys) {
      const appearances = lesson.exercises.filter((exercise) =>
        targetIds(exercise).includes(code),
      ).length
      expect(appearances, `${code} should appear at least twice`).toBeGreaterThanOrEqual(2)
    }
  })

  it('never uses letters outside the known/new/weak pool', () => {
    const progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي'])
    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(42), now: 0 })
    const allowed = allowedPool(progress, lesson)

    expect(lesson.newKeys.length).toBeLessThanOrEqual(2)
    for (const exercise of lesson.exercises) {
      for (const keyId of targetIds(exercise)) {
        expect(allowed.has(keyId), `${exercise.type} uses ${keyId}`).toBe(true)
      }
    }
  })

  it('does not let the lam-alef macro skip م and ي in the introduction order', () => {
    const progress = progressWith(['ar:ا', 'ar:ل', 'ar:لا'], 3, 3)
    expect(nextNewKeyIds(progress)).toEqual(['ar:م', 'ar:ي'])
  })

  it('does not repeat a phrase inside one lesson', () => {
    const progress = progressWith(KEY_ORDER.slice(0, 12))
    const lesson = planLesson(progress, PHRASES, {
      rng: mulberry32(7),
      now: 0,
      targetExercises: 14,
    })
    const ids = lesson.exercises.flatMap((exercise) =>
      exercise.type === 'word' || exercise.type === 'phrase' ? [exercise.phrase.id] : [],
    )
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('practices a partially introduced key instead of deadlocking progression', () => {
    let progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي'], 3)
    progress = {
      ...progress,
      keys: {
        ...progress.keys,
        'ar:ب': {
          keyId: 'ar:ب',
          seen: 2,
          correct: 2,
          incorrect: 0,
          totalTimeMs: 500,
          timedCount: 1,
          lastSeenAt: 1,
        },
      },
    }

    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(1), now: 5000 })

    expect(
      lesson.newKeys.length > 0 ||
        lesson.exercises.some((exercise) => targetIds(exercise).includes('ar:ب')),
    ).toBe(true)
  })

  it('does not let the lam-alef macro block the mastery gate', () => {
    const progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي'], 3)
    progress.keys['ar:لا'] = {
      keyId: 'ar:لا',
      seen: 1,
      correct: 1,
      incorrect: 0,
      totalTimeMs: 0,
      timedCount: 0,
      lastSeenAt: 1,
    }

    expect(
      planLesson(progress, PHRASES, { rng: mulberry32(6), now: 0 }).newKeys.length,
    ).toBeGreaterThan(0)
  })

  it('unlocks new keys across successive fully-correct lessons', () => {
    let progress = emptyProgress(0)
    const introduced = new Set<string>()

    for (let index = 0; index < 12; index += 1) {
      const lesson = planLesson(progress, PHRASES, {
        rng: mulberry32(index + 1),
        now: index * 10_000,
      })
      lesson.newKeys.forEach((keyId) => introduced.add(keyId))

      for (const exercise of lesson.exercises) {
        for (const keyId of targetIds(exercise)) {
          if (keyId === 'space') continue
          progress = applyKeyUpdate(progress, {
            keyId,
            correct: true,
            dtMs: 900,
            at: index * 10_000,
          })
        }
        if (exercise.type === 'key' && exercise.keyId === 'ar:لا') {
          progress = applyKeyUpdate(progress, {
            keyId: 'ar:لا',
            correct: true,
            dtMs: null,
            at: index * 10_000,
          })
        }
        if (exercise.type === 'word' || exercise.type === 'phrase') {
          progress = applyPhraseComplete(progress, exercise.phrase.id, index * 10_000)
        }
      }
      progress = { ...progress, lessonCount: progress.lessonCount + 1 }
    }

    expect(introduced.size).toBeGreaterThanOrEqual(10)
    expect(Object.keys(progress.keys).length).toBeGreaterThanOrEqual(10)
  })

  it('does not introduce new keys until introduced keys have been seen three times', () => {
    const progress = progressWith(['ar:ا', 'ar:ل'], 2, 2)
    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(5), now: 0 })
    expect(lesson.newKeys).toEqual([])
    expect(lesson.exercises.length).toBeGreaterThanOrEqual(8)
    for (const exercise of lesson.exercises) {
      for (const keyId of targetIds(exercise)) {
        expect(['ar:ا', 'ar:ل', 'space']).toContain(keyId)
      }
    }
  })

  it('introduces new keys for a slow but accurate learner', () => {
    let progress = progressWith(['ar:ا', 'ar:ل'], 3, 3)
    progress = {
      ...progress,
      keys: {
        ...progress.keys,
        'ar:ا': { ...progress.keys['ar:ا']!, totalTimeMs: 9000, timedCount: 3 },
        'ar:ل': { ...progress.keys['ar:ل']!, totalTimeMs: 9000, timedCount: 3 },
      },
    }

    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(11), now: 0 })

    expect(
      lesson.exercises.some((exercise) => exercise.type === 'word' || exercise.type === 'phrase'),
    ).toBe(true)

    expect(lesson.weakKeys).toEqual(['ar:ا', 'ar:ل'])
    expect(lesson.newKeys).toEqual(['ar:م', 'ar:ي'])
  })

  it('drills weak keys alongside newly introduced keys', () => {
    let progress = progressWith(['ar:ا', 'ar:ل'], 3, 3)
    progress = {
      ...progress,
      keys: {
        ...progress.keys,
        'ar:ب': {
          keyId: 'ar:ب',
          seen: 4,
          correct: 2,
          incorrect: 2,
          totalTimeMs: 0,
          timedCount: 0,
          lastSeenAt: 1,
        },
      },
    }

    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(12), now: 0 })

    expect(lesson.newKeys).toEqual(['ar:ت', 'ar:ن'])
    expect(
      lesson.exercises.filter(
        (exercise) => exercise.type === 'revision' && exercise.keyId === 'ar:ب',
      ).length,
    ).toBeGreaterThanOrEqual(3)
  })

  it('caps weak drills when new keys are introduced', () => {
    const progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي', 'ar:ب', 'ar:ت'], 4, 2)
    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(13), now: 0 })
    const revisionKeys = new Set(
      lesson.exercises.flatMap((exercise) =>
        exercise.type === 'revision' ? [exercise.keyId] : [],
      ),
    )

    expect(revisionKeys.size).toBeLessThanOrEqual(3)
    for (const keyId of revisionKeys) {
      const appearances = lesson.exercises.filter((exercise) =>
        targetIds(exercise).includes(keyId),
      ).length
      expect(appearances).toBeGreaterThanOrEqual(3)
    }
    for (const keyId of lesson.newKeys) {
      const appearances = lesson.exercises.filter((exercise) =>
        targetIds(exercise).includes(keyId),
      ).length
      expect(appearances).toBeGreaterThanOrEqual(2)
    }
  })

  it('does not unlock new keys from wrong presses alone', () => {
    let progress = emptyProgress(0)
    progress = {
      ...progress,
      keys: {
        'ar:ا': {
          keyId: 'ar:ا',
          seen: 20,
          correct: 0,
          incorrect: 20,
          totalTimeMs: 0,
          timedCount: 0,
          lastSeenAt: 1,
        },
        'ar:ل': {
          keyId: 'ar:ل',
          seen: 20,
          correct: 0,
          incorrect: 20,
          totalTimeMs: 0,
          timedCount: 0,
          lastSeenAt: 2,
        },
      },
    }

    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(14), now: 0 })

    expect(lesson.newKeys).toEqual([])
  })

  it('covers every weak key when new keys are locked', () => {
    let progress = progressWith(['ar:ا', 'ar:ل'], 2, 2)
    const weakKeys = ['ar:ة', 'ar:ئ', 'ar:ظ', 'ar:ث', 'ar:ذ', 'ar:غ']
    const keys = { ...progress.keys }
    weakKeys.forEach((keyId, index) => {
      keys[keyId] = {
        keyId,
        seen: 4,
        correct: 2,
        incorrect: 2,
        totalTimeMs: 0,
        timedCount: 0,
        lastSeenAt: index + 1,
      }
    })
    progress = { ...progress, keys }

    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(15), now: 0 })

    expect(lesson.newKeys).toEqual([])
    for (const keyId of weakKeys) {
      expect(lesson.exercises.some((exercise) => targetIds(exercise).includes(keyId))).toBe(true)
    }
  })

  it('produces a revision lesson from weak keys without introducing new ones', () => {
    let progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي'], 4, 4)
    const weakStats = progressWith(['ar:ب'], 4, 3).keys['ar:ب']!
    progress = { ...progress, keys: { ...progress.keys, 'ar:ب': weakStats } }
    const lesson = planLesson(progress, PHRASES, { mode: 'revision', rng: mulberry32(2), now: 0 })
    expect(lesson.kind).toBe('revision')
    expect(lesson.newKeys).toEqual([])
    expect(lesson.weakKeys).toContain('ar:ب')
    expect(lesson.exercises.some((exercise) => exercise.type === 'revision')).toBe(true)

    for (const exercise of lesson.exercises) {
      if (exercise.type === 'revision') expect(lesson.weakKeys).toContain(exercise.keyId)
      if (exercise.type === 'key' || exercise.type === 'form') {
        expect(['ar:ب', 'ar:ا', 'ar:ل', 'ar:م', 'ar:ي']).toContain(exercise.keyId)
      }
    }
  })

  it('drills every weak key at least three times', () => {
    const progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي', 'ar:ب', 'ar:ت'], 4, 2)
    const lesson = planLesson(progress, PHRASES, { mode: 'revision', rng: mulberry32(3), now: 0 })
    for (const weakKey of lesson.weakKeys) {
      const appearances = lesson.exercises.filter((exercise) =>
        targetIds(exercise).includes(weakKey),
      ).length
      expect(appearances, `${weakKey} weak coverage`).toBeGreaterThanOrEqual(3)
    }
  })

  it('is deterministic with an injected RNG', () => {
    const progress = progressWith(['ar:ا', 'ar:ل', 'ar:م', 'ar:ي'])
    const first = planLesson(progress, PHRASES, { rng: mulberry32(99), now: 1000 })
    const second = planLesson(progress, PHRASES, { rng: mulberry32(99), now: 1000 })
    expect(first.exercises.map((exercise) => exercise.type)).toEqual(
      second.exercises.map((exercise) => exercise.type),
    )
    expect(first.exercises.map((exercise) => targetIds(exercise).join(','))).toEqual(
      second.exercises.map((exercise) => targetIds(exercise).join(',')),
    )
  })

  it('enters endgame without crashing when every key is known', () => {
    const progress = progressWith(KEY_ORDER, 5, 5)
    const lesson = planLesson(progress, PHRASES, { rng: mulberry32(4), now: 0 })
    expect(lesson.newKeys).toEqual([])
    expect(lesson.exercises.length).toBeGreaterThanOrEqual(8)
  })
})
