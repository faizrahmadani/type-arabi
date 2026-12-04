export type Locale = 'id' | 'en'
export type Level = 'A1' | 'A2' | 'B1'
export type Theme = 'naskh' | 'andalus' | 'desert' | 'night'
export type Finger = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb'
export type FormName = 'isolated' | 'initial' | 'medial' | 'final'

export type Category =
  | 'greetings'
  | 'family'
  | 'food'
  | 'home'
  | 'time'
  | 'directions'
  | 'shopping'
  | 'school'
  | 'work'
  | 'weather'
  | 'general'

export interface PhraseSeed {
  id: string
  arabic: string
  arabicPlain: string
  transliteration: string
  translation: Record<Locale, string>
  audio: string
  level: Level
  category: Category
  notes?: string
}

export interface Phrase extends PhraseSeed {
  /** Logical key ids derived from arabicPlain. Never edited by hand. */
  keys: string[]
  wordCount: number
}

export interface KeyForms {
  isolated: string
  initial?: string
  medial?: string
  final?: string
}

export interface KeyDef {
  id: string
  char: string
  /** Two logical characters produced by one physical key (lam-alef). */
  sequence?: string[]
  code: string
  shift: boolean
  row: 0 | 1 | 2 | 3
  finger: Finger
  isHome: boolean
  forms: KeyForms
}

export interface KeyStats {
  keyId: string
  seen: number
  correct: number
  incorrect: number
  totalTimeMs: number
  timedCount: number
  lastSeenAt: number
}

export interface PhraseStats {
  phraseId: string
  seen: number
  lastSeenAt: number
}

export interface Progress {
  version: number
  keys: Record<string, KeyStats>
  phrases: Record<string, PhraseStats>
  lessonCount: number
  createdAt: number
  lastSavedAt: number
}

export interface Settings {
  locale: Locale
  theme: Theme
  showKeyboard: boolean
  showLatinKeys: boolean
  showHarakat: boolean
  audioEnabled: boolean
}

export type Exercise =
  | { type: 'key'; keyId: string }
  | { type: 'form'; keyId: string; form: FormName }
  | { type: 'word'; phrase: Phrase }
  | { type: 'phrase'; phrase: Phrase }
  | { type: 'revision'; keyId: string }

export interface Lesson {
  id: string
  kind: 'regular' | 'revision'
  exercises: Exercise[]
  newKeys: string[]
  weakKeys: string[]
  newPhrases: string[]
}

export interface SessionResult {
  startedAt: number
  finishedAt: number
  correctPresses: number
  wrongPresses: number
  charactersTyped: number
  cpm: number
  accuracy: number
}
