import { describe, expect, it } from 'vitest'
import {
  countWords,
  keysForText,
  normalizeForTyping,
  stripHarakat,
  unknownCharsForText,
} from '@/domain/normalize'

describe('normalizeForTyping', () => {
  it.each([
    ['مَرْحَبًا', 'مرحبا'],
    ['كِتَاب', 'كتاب'],
    ['مَدْرَسَة', 'مدرسة'],
    ['قُرْآن', 'قرآن'],
    ['ـبَـ', 'ب'],
    ['بَابٌ', 'باب'],
  ])('removes harakat and tatweel: %s -> %s', (input, expected) => {
    expect(normalizeForTyping(input)).toBe(expected)
  })

  it('removes optional punctuation but keeps spaces', () => {
    expect(normalizeForTyping('نَعَمْ، شُكْرًا!')).toBe('نعم شكرا')
    expect(normalizeForTyping('  مَا   اسْمُكَ ؟ ')).toBe('ما اسمك')
  })

  it('preserves alef variants, ta marbuta, and alef maqsura', () => {
    expect(normalizeForTyping('أ إ آ ا')).toBe('أ إ آ ا')
    expect(normalizeForTyping('ة')).toBe('ة')
    expect(normalizeForTyping('ى')).toBe('ى')
  })

  it('converts presentation lam-alef ligatures into two letters', () => {
    expect(normalizeForTyping('\uFEFB')).toBe('لا')
    expect(keysForText('\uFEFB')).toEqual(['ar:ل', 'ar:ا'])
  })

  it('returns an empty string for punctuation-only input', () => {
    expect(normalizeForTyping('،؛؟!')).toBe('')
  })

  it('is NFC-normalized and idempotent', () => {
    const once = normalizeForTyping('مَرْحَبًا')
    expect(once).toBe(normalizeForTyping(once))
    expect(once.normalize('NFC')).toBe(once)
  })
})

describe('typing sequence helpers', () => {
  it('derives logical keys including spaces', () => {
    expect(keysForText('مِنْ بَيْتٍ')).toEqual(['ar:م', 'ar:ن', 'space', 'ar:ب', 'ar:ي', 'ar:ت'])
  })

  it('reports unknown characters instead of silently dropping them', () => {
    expect(unknownCharsForText('ب1')).toEqual(['1'])
    expect(unknownCharsForText('ب')).toEqual([])
  })

  it('counts words from plain text', () => {
    expect(countWords('  ')).toBe(0)
    expect(countWords('مِنْ بَيْتٍ')).toBe(2)
  })

  it('strips harakat without changing base letters', () => {
    expect(stripHarakat('أُمّ')).toBe('أم')
  })
})
