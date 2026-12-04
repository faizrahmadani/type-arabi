import phrasesJson from '@/content/phrases/ar-a1.json'
import { countWords, keysForText } from './normalize'
import type { Phrase, PhraseSeed } from './types'

export const PHRASE_SEEDS = phrasesJson as PhraseSeed[]

export const PHRASES: readonly Phrase[] = PHRASE_SEEDS.map((seed) => ({
  ...seed,
  keys: keysForText(seed.arabicPlain),
  wordCount: countWords(seed.arabicPlain),
}))

export const PHRASES_BY_ID: ReadonlyMap<string, Phrase> = new Map(
  PHRASES.map((phrase) => [phrase.id, phrase]),
)

export function getPhrase(id: string): Phrase | undefined {
  return PHRASES_BY_ID.get(id)
}
