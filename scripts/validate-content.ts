import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { KEY_ORDER, LETTER_KEYS } from '../src/domain/layout'
import {
  countWords,
  keysForText,
  normalizeForTyping,
  stripHarakat,
  unknownCharsForText,
} from '../src/domain/normalize'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const phrasesDir = path.join(root, 'src/content/phrases')
const categoriesPath = path.join(root, 'src/content/categories.json')

interface Seed {
  id?: unknown
  arabic?: unknown
  arabicPlain?: unknown
  transliteration?: unknown
  translation?: { id?: unknown; en?: unknown }
  audio?: unknown
  level?: unknown
  category?: unknown
}

const errors: string[] = []
const warnings: string[] = []
const categories = JSON.parse(fs.readFileSync(categoriesPath, 'utf8')) as {
  categories: Array<{ id: string }>
}
const categoryIds = new Set(categories.categories.map((category) => category.id))
const layoutIds = new Set(LETTER_KEYS.map((key) => key.id))
const stages: Array<{ name: string; keys: string[] }> = [
  { name: '1', keys: ['ا', 'ل', 'م', 'ي', 'لا'] },
  { name: '2', keys: ['ب', 'ت', 'ن'] },
  { name: '3', keys: ['و', 'س'] },
  { name: '4', keys: ['ك', 'ش'] },
  { name: '5', keys: ['ر', 'د'] },
  { name: '6', keys: ['أ'] },
  { name: '7', keys: ['ج', 'ح', 'ع', 'ه', 'خ'] },
  { name: '8', keys: ['ف', 'ق'] },
  { name: '9', keys: ['ط', 'ص', 'ض'] },
  { name: '10', keys: ['ز', 'ظ'] },
  { name: '11', keys: ['ث', 'ذ'] },
  { name: '12', keys: ['غ'] },
  { name: '13', keys: ['ة', 'ى', 'ء'] },
  { name: '14', keys: ['ؤ', 'ئ'] },
  { name: '15', keys: ['إ', 'آ'] },
]

const files = fs
  .readdirSync(phrasesDir)
  .filter((file) => file.endsWith('.json'))
  .sort()

const entries: Array<{
  file: string
  seed: Seed
  plain: string
  keys: string[]
  wordCount: number
}> = []
const ids = new Map<string, string>()
const plains = new Map<string, string>()

for (const file of files) {
  const parsed = JSON.parse(fs.readFileSync(path.join(phrasesDir, file), 'utf8')) as Seed[]
  if (!Array.isArray(parsed)) {
    errors.push(`${file}: root must be an array`)
    continue
  }

  parsed.forEach((seed, index) => {
    const where = `${file}[${index}]${typeof seed.id === 'string' ? ` (${seed.id})` : ''}`

    if (typeof seed.id !== 'string' || !/^ar-\d{4}$/.test(seed.id)) {
      errors.push(`${where}: id must match ar-NNNN`)
      return
    }
    if (ids.has(seed.id)) errors.push(`${where}: duplicate id, first in ${ids.get(seed.id)}`)
    ids.set(seed.id, file)

    for (const field of ['arabic', 'arabicPlain', 'transliteration', 'audio'] as const) {
      if (typeof seed[field] !== 'string' || seed[field].length === 0) {
        errors.push(`${where}: ${field} must be a non-empty string`)
      }
    }
    if (typeof seed.arabic !== 'string' || typeof seed.arabicPlain !== 'string') return

    if (
      !seed.translation ||
      typeof seed.translation.id !== 'string' ||
      typeof seed.translation.en !== 'string'
    ) {
      errors.push(`${where}: translation.id and translation.en are required`)
    }
    if (typeof seed.level !== 'string' || !['A1', 'A2', 'B1'].includes(seed.level)) {
      errors.push(`${where}: invalid level`)
    }
    if (typeof seed.category !== 'string' || !categoryIds.has(seed.category)) {
      errors.push(`${where}: unknown category "${String(seed.category)}"`)
    }
    if (typeof seed.audio === 'string' && !/^audio\/ar\/[a-z0-9-]+\.mp3$/.test(seed.audio)) {
      errors.push(`${where}: audio must match audio/ar/<slug>.mp3`)
    }

    const stripped = stripHarakat(seed.arabic)
    if (seed.arabicPlain !== stripped) {
      errors.push(
        `${where}: arabicPlain "${seed.arabicPlain}" != stripHarakat(arabic) "${stripped}"`,
      )
    }
    if (seed.arabic.normalize('NFC') !== seed.arabic) {
      errors.push(`${where}: arabic is not NFC-normalized`)
    }
    if (/[A-Za-z]/.test(seed.arabic)) {
      errors.push(`${where}: arabic contains Latin letters`)
    }

    const unknown = unknownCharsForText(seed.arabicPlain)
    if (unknown.length > 0) {
      errors.push(`${where}: unknown characters ${JSON.stringify(unknown)}`)
    }

    const keys = keysForText(seed.arabicPlain)
    if (keys.length === 0) errors.push(`${where}: empty typing sequence`)
    for (const keyId of keys) {
      if (!layoutIds.has(keyId) && keyId !== 'space') {
        errors.push(`${where}: key ${keyId} is not in ar-101 layout`)
      }
    }
    if (normalizeForTyping(seed.arabicPlain) !== seed.arabicPlain) {
      errors.push(`${where}: arabicPlain is not normalized for typing`)
    }

    const phraseKey = seed.arabicPlain
    if (plains.has(phraseKey)) {
      errors.push(`${where}: duplicate phrase text, first in ${plains.get(phraseKey)}`)
    }
    plains.set(phraseKey, file)

    const wordCount = countWords(seed.arabicPlain)
    if (wordCount === 0) errors.push(`${where}: empty phrase`)
    if (wordCount > 6) errors.push(`${where}: phrase has ${wordCount} words (MVP max 6)`)

    entries.push({ file, seed, plain: seed.arabicPlain, keys, wordCount })
  })
}

const cumulative = new Set<string>(['space'])
const stageReport: string[] = []
for (const stage of stages) {
  for (const char of stage.keys) cumulative.add(`ar:${char}`)
  const playable = entries.filter((entry) => entry.keys.every((keyId) => cumulative.has(keyId)))
  stageReport.push(
    `  stage ${stage.name.padStart(2)}: ${String(playable.length).padStart(3)} playable entries`,
  )
  if (playable.length < 20) {
    warnings.push(
      `stage ${stage.name} has only ${playable.length} playable entries (PRD target: 20)`,
    )
  }
}

const covered = new Set(entries.flatMap((entry) => entry.keys))
// `ar:لا` is a physical macro target; text always yields ل + ا (FR-07).
const uncovered = KEY_ORDER.filter((keyId) => keyId !== 'ar:لا' && !covered.has(keyId))
if (uncovered.length > 0) warnings.push(`keys without content: ${uncovered.join(', ')}`)

if (entries.length < 150) {
  warnings.push(`content seed has ${entries.length} entries; MVP target is 150`)
}

const missingAudio = entries.filter(
  (entry) =>
    typeof entry.seed.audio === 'string' &&
    !fs.existsSync(path.join(root, 'public', entry.seed.audio)),
)
if (missingAudio.length > 0) {
  warnings.push(
    `${missingAudio.length}/${entries.length} audio files are not present yet (content milestone)`,
  )
}

console.log('Type.عربي content validation')
console.log(`  files: ${files.join(', ')}`)
console.log(`  entries: ${entries.length}`)
console.log(`  logical keys: ${LETTER_KEYS.length} (target 37)`)
console.log('  playable coverage by introduction stage:')
console.log(stageReport.join('\n'))

if (warnings.length > 0) {
  console.log('\nWarnings (non-blocking):')
  for (const warning of warnings) console.log(`  - ${warning}`)
}

if (errors.length > 0) {
  console.error(`\nErrors (${errors.length}):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log('\nOK: content is structurally valid.')
