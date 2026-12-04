import { describe, expect, it } from 'vitest'
import { PHRASES } from '@/domain/content'
import { LETTER_KEYS } from '@/domain/layout'
import { keysForText, unknownCharsForText } from '@/domain/normalize'

describe('seed content', () => {
  const layoutIds = new Set(LETTER_KEYS.map((key) => key.id))

  it('contains uniquely identified, playable phrases', () => {
    const ids = new Set(PHRASES.map((phrase) => phrase.id))
    const plains = new Set(PHRASES.map((phrase) => phrase.arabicPlain))
    expect(ids.size).toBe(PHRASES.length)
    expect(plains.size).toBe(PHRASES.length)
    expect(PHRASES.length).toBeGreaterThanOrEqual(50)

    for (const phrase of PHRASES) {
      expect(phrase.keys.length).toBeGreaterThan(0)
      expect(unknownCharsForText(phrase.arabicPlain)).toEqual([])
      expect(phrase.keys).toEqual(keysForText(phrase.arabicPlain))
      for (const keyId of phrase.keys) {
        expect(layoutIds.has(keyId) || keyId === 'space', `${phrase.id}: ${keyId}`).toBe(true)
      }
      expect(phrase.wordCount).toBeLessThanOrEqual(6)
      expect(phrase.translation.id).toBeTruthy()
      expect(phrase.translation.en).toBeTruthy()
    }
  })

  it('covers all 37 logical keys including the lam-alef macro exercise target', () => {
    const covered = new Set(PHRASES.flatMap((phrase) => phrase.keys))
    for (const key of LETTER_KEYS) {
      if (key.id === 'ar:لا') continue
      expect(covered.has(key.id), `${key.id} is not covered by seed content`).toBe(true)
    }
  })

  it('contains both single words and multi-word phrases', () => {
    expect(PHRASES.some((phrase) => phrase.wordCount === 1)).toBe(true)
    expect(PHRASES.some((phrase) => phrase.wordCount > 1)).toBe(true)
  })
})
