import layoutJson from '../content/layouts/ar-101.json'
import type { KeyDef } from './types'

interface LayoutFile {
  id: string
  name: string
  direction: 'rtl'
  keys: KeyDef[]
}

export const LAYOUT = layoutJson as LayoutFile
export const LETTER_KEYS: readonly KeyDef[] = LAYOUT.keys
export const SPACE_KEY_ID = 'space'

/**
 * Introduction order from PRD section 10.3. `لا` is the physical B macro:
 * it is introduced right after the first stage and tracked as its own key,
 * while words still match ل + ا (FR-07).
 */
export const KEY_ORDER: readonly string[] = [
  'ar:ا',
  'ar:ل',
  'ar:م',
  'ar:ي',
  'ar:لا',
  'ar:ب',
  'ar:ت',
  'ar:ن',
  'ar:و',
  'ar:س',
  'ar:ك',
  'ar:ش',
  'ar:ر',
  'ar:د',
  'ar:أ',
  'ar:ج',
  'ar:ح',
  'ar:ع',
  'ar:ه',
  'ar:خ',
  'ar:ف',
  'ar:ق',
  'ar:ط',
  'ar:ص',
  'ar:ض',
  'ar:ز',
  'ar:ظ',
  'ar:ث',
  'ar:ذ',
  'ar:غ',
  'ar:ة',
  'ar:ى',
  'ar:ء',
  'ar:ؤ',
  'ar:ئ',
  'ar:إ',
  'ar:آ',
]

const byId = new Map(LETTER_KEYS.map((key) => [key.id, key]))
const byChar = new Map(LETTER_KEYS.map((key) => [key.char, key.id]))
const byCode = new Map<string, Map<boolean, KeyDef>>()

for (const key of LETTER_KEYS) {
  const shifts = byCode.get(key.code) ?? new Map<boolean, KeyDef>()
  shifts.set(key.shift, key)
  byCode.set(key.code, shifts)
}

export function getKey(keyId: string): KeyDef | undefined {
  return byId.get(keyId)
}

export function keyIdForChar(char: string): string | undefined {
  return byChar.get(char)
}

export function resolvePhysicalKey(code: string, shift: boolean): KeyDef | undefined {
  return byCode.get(code)?.get(shift)
}

export interface ResolvedPress {
  /** The key that owns the physical button, e.g. `ar:لا` for B. */
  primaryId: string
  /** Logical ids consumed while typing, e.g. [`ar:ل`, `ar:ا`] for B. */
  logicalIds: string[]
}

function logicalIdsOf(key: KeyDef): string[] {
  if (!key.sequence) return [key.id]
  return key.sequence
    .map((char) => keyIdForChar(char))
    .filter((id): id is string => id !== undefined)
}

/**
 * Resolve a keydown to logical Arabic keys.
 *
 * Priority: an Arabic `event.key` (OS Arabic layout active) wins. Otherwise the
 * physical `event.code` + Shift maps a US QWERTY key to the Arabic 101 layout.
 * Digits/punctuation and unmapped keys return null.
 */
export function resolvePress(keyValue: string, code: string, shift: boolean): ResolvedPress | null {
  const arabicChar = Array.from(keyValue).length === 1 ? keyIdForChar(keyValue) : undefined
  if (arabicChar) {
    const key = byId.get(arabicChar)
    if (!key) return null
    return { primaryId: key.id, logicalIds: logicalIdsOf(key) }
  }

  if (code === 'Space' || keyValue === ' ') {
    return { primaryId: SPACE_KEY_ID, logicalIds: [SPACE_KEY_ID] }
  }

  const key = resolvePhysicalKey(code, shift)
  if (!key) return null
  return { primaryId: key.id, logicalIds: logicalIdsOf(key) }
}

export interface KeyboardRow {
  code: string
  base?: KeyDef
  shift?: KeyDef
}

const ROW_CODES: string[][] = [
  [
    'Backquote',
    'Digit1',
    'Digit2',
    'Digit3',
    'Digit4',
    'Digit5',
    'Digit6',
    'Digit7',
    'Digit8',
    'Digit9',
    'Digit0',
    'Minus',
    'Equal',
  ],
  [
    'KeyQ',
    'KeyW',
    'KeyE',
    'KeyR',
    'KeyT',
    'KeyY',
    'KeyU',
    'KeyI',
    'KeyO',
    'KeyP',
    'BracketLeft',
    'BracketRight',
  ],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
]

export const KEYBOARD_ROWS: readonly KeyboardRow[][] = ROW_CODES.map((codes) =>
  codes.map((code) => ({
    code,
    base: resolvePhysicalKey(code, false),
    shift: resolvePhysicalKey(code, true),
  })),
)

export function keyIdsForText(text: string): { ids: string[]; unknown: string[] } {
  const ids: string[] = []
  const unknown: string[] = []
  for (const char of Array.from(text)) {
    if (char === ' ') {
      ids.push(SPACE_KEY_ID)
      continue
    }
    const id = keyIdForChar(char)
    if (id) ids.push(id)
    else unknown.push(char)
  }
  return { ids, unknown }
}

export function isLetterKeyId(keyId: string): boolean {
  return byId.has(keyId)
}
