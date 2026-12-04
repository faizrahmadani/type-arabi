import { describe, expect, it } from 'vitest'
import {
  KEY_ORDER,
  KEYBOARD_ROWS,
  LETTER_KEYS,
  getKey,
  keyIdForChar,
  resolvePhysicalKey,
  resolvePress,
} from '@/domain/layout'

describe('Arabic 101 layout', () => {
  it('has 37 unique logical keys', () => {
    expect(LETTER_KEYS).toHaveLength(37)
    expect(new Set(LETTER_KEYS.map((key) => key.id)).size).toBe(37)
    expect(new Set(KEY_ORDER).size).toBe(37)
    expect([...KEY_ORDER].sort()).toEqual([...LETTER_KEYS.map((key) => key.id)].sort())
  })

  it.each([
    ['KeyH', false, 'ar:ا'],
    ['KeyH', true, 'ar:أ'],
    ['KeyY', true, 'ar:إ'],
    ['KeyN', true, 'ar:آ'],
    ['KeyF', false, 'ar:ب'],
    ['KeyG', false, 'ar:ل'],
    ['KeyX', false, 'ar:ء'],
    ['KeyM', false, 'ar:ة'],
    ['KeyN', false, 'ar:ى'],
    ['KeyC', false, 'ar:ؤ'],
    ['KeyZ', false, 'ar:ئ'],
    ['Backquote', false, 'ar:ذ'],
  ])('maps %s (shift=%s) to %s', (code, shift, expected) => {
    expect(resolvePhysicalKey(code, shift)?.id).toBe(expected)
  })

  it('maps the B macro to ل + ا', () => {
    const press = resolvePress('b', 'KeyB', false)
    expect(press).toEqual({ primaryId: 'ar:لا', logicalIds: ['ar:ل', 'ar:ا'] })
  })

  it('prefers a real Arabic event.key over the physical code', () => {
    expect(resolvePress('ا', 'KeyQ', false)).toEqual({
      primaryId: 'ar:ا',
      logicalIds: ['ar:ا'],
    })
    expect(resolvePress('ب', 'KeyQ', false)?.primaryId).toBe('ar:ب')
  })

  it('maps space and rejects unmapped keys', () => {
    expect(resolvePress(' ', 'Space', false)?.logicalIds).toEqual(['space'])
    expect(resolvePress('1', 'Digit1', false)).toBeNull()
    expect(resolvePress('Enter', 'Enter', false)).toBeNull()
  })

  it('every logical key is reachable from a physical code + shift', () => {
    for (const key of LETTER_KEYS) {
      const resolved = resolvePhysicalKey(key.code, key.shift)
      expect(resolved?.id, `${key.id} (${key.code}, shift=${key.shift})`).toBe(key.id)
    }
  })

  it('provides isolated forms and omits initial forms for non-connecting letters', () => {
    for (const key of LETTER_KEYS) {
      expect(key.forms.isolated, key.id).toBeTruthy()
    }
    expect(getKey('ar:د')?.forms.initial).toBeUndefined()
    expect(getKey('ar:ا')?.forms.medial).toBeUndefined()
    expect(getKey('ar:ب')?.forms.initial).toBe('بـ')
  })

  it('builds LTR physical rows with Arabic labels', () => {
    expect(KEYBOARD_ROWS).toHaveLength(4)
    expect(KEYBOARD_ROWS[2]?.[0]?.code).toBe('KeyA')
    expect(KEYBOARD_ROWS[2]?.[0]?.base?.char).toBe('ش')
    expect(keyIdForChar('م')).toBe('ar:م')
  })
})
