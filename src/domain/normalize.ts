import { keyIdsForText } from './layout'

const TATWEEL = '\u0640'
const HARAKAT = /[\u064B-\u0652\u0670]/g
const OPTIONAL_PUNCTUATION = /[،؛؟!.,"'«»…]/g

/** Presentation-form lam-alef characters that may leak in from copied text. */
const LIGATURES: Record<string, string> = {
  '\uFEFB': 'لا',
  '\uFEFC': 'لا',
  '\uFEF7': 'لأ',
  '\uFEF8': 'لأ',
  '\uFEF9': 'لإ',
  '\uFEFA': 'لإ',
  '\uFEF5': 'لآ',
  '\uFEF6': 'لآ',
}

/**
 * Convert display text into the sequence the learner actually types.
 * Harakat and tatweel are dropped, optional punctuation is dropped, but
 * alef variants (`ا أ إ آ`), `ة` and `ى` are deliberately preserved.
 */
export function normalizeForTyping(text: string): string {
  let normalized = ''
  for (const char of Array.from(text.normalize('NFC'))) {
    normalized += LIGATURES[char] ?? char
  }
  return normalized
    .replace(/\u0640/g, '')
    .replace(HARAKAT, '')
    .replace(OPTIONAL_PUNCTUATION, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function stripHarakat(text: string): string {
  return text
    .normalize('NFC')
    .replace(HARAKAT, '')
    .replace(/\u0640/g, '')
}

/** Display-only: keep tatweel so form prompts (بـ / ـبـ / ـب) stay distinct. */
export function stripHarakatKeepTatweel(text: string): string {
  return text.normalize('NFC').replace(HARAKAT, '')
}

export function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length
}

/** Logical key sequence for a phrase, including `space` between words. */
export function keysForText(text: string): string[] {
  return keyIdsForText(normalizeForTyping(text)).ids
}

export function unknownCharsForText(text: string): string[] {
  return keyIdsForText(normalizeForTyping(text)).unknown
}

export function isPunctuationOnly(text: string): boolean {
  return normalizeForTyping(text) === '' && text.trim() !== ''
}

export { TATWEEL }
