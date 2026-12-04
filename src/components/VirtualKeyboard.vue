<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { KEYBOARD_ROWS } from '@/domain/layout'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    nextKeyId?: string | null
    learned?: readonly string[]
    showLatin?: boolean
    compact?: boolean
  }>(),
  {
    nextKeyId: null,
    learned: () => [],
    showLatin: true,
    compact: false,
  },
)

const learnedSet = computed(() => new Set(props.learned))

const CODE_LABELS: Record<string, string> = {
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
}

function latinLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  return CODE_LABELS[code] ?? code
}

function isActive(code: string): boolean {
  const row = KEYBOARD_ROWS.flat().find((entry) => entry.code === code)
  if (!row) return false
  return row.base?.id === props.nextKeyId || row.shift?.id === props.nextKeyId
}

function isDim(code: string): boolean {
  const row = KEYBOARD_ROWS.flat().find((entry) => entry.code === code)
  const base = row?.base
  if (!base) return true
  if (props.learned.length === 0) return false
  return !learnedSet.value.has(base.id) && base.id !== props.nextKeyId
}

function shiftActive(code: string): boolean {
  const row = KEYBOARD_ROWS.flat().find((entry) => entry.code === code)
  return row?.shift?.id === props.nextKeyId
}

const shiftKeyActive = computed(() =>
  KEYBOARD_ROWS.flat().some((entry) => entry.shift?.id === props.nextKeyId),
)
</script>

<template>
  <div
    class="virtual-keyboard"
    :class="{ 'virtual-keyboard--compact': compact }"
    role="group"
    :aria-label="t('a11y.keyboardLabel')"
  >
    <div v-for="(row, rowIndex) in KEYBOARD_ROWS" :key="rowIndex" class="keyboard-row">
      <kbd
        v-for="entry in row"
        :key="entry.code"
        class="keyboard-key"
        :class="{
          'is-active': isActive(entry.code),
          'is-dim': isDim(entry.code),
          'is-home': entry.base?.isHome,
          'is-empty': !entry.base,
        }"
        :aria-label="
          entry.base ? `${entry.base.char} (${latinLabel(entry.code)})` : latinLabel(entry.code)
        "
      >
        <span
          v-if="entry.shift && entry.shift.char !== entry.base?.char"
          class="keyboard-key__shift"
        >
          {{ entry.shift.char }}
        </span>
        <span class="keyboard-key__arabic">{{ entry.base?.char ?? '' }}</span>
        <span v-if="showLatin" class="keyboard-key__latin">{{ latinLabel(entry.code) }}</span>
        <span
          v-if="entry.base && shiftActive(entry.code)"
          class="keyboard-key__shift-badge"
          aria-hidden="true"
        >
          Shift
        </span>
      </kbd>
    </div>
    <div class="keyboard-row keyboard-row--bottom">
      <kbd class="keyboard-key keyboard-key--shift" :class="{ 'is-active': shiftKeyActive }">
        Shift
      </kbd>
      <kbd
        class="keyboard-key keyboard-key--space"
        :class="{ 'is-active': nextKeyId === 'space' }"
        :aria-label="t('a11y.spaceKey')"
      >
        <span v-if="showLatin" class="keyboard-key__latin">space</span>
      </kbd>
    </div>
    <p v-if="shiftKeyActive" class="keyboard-shift-hint">{{ t('a11y.shiftHint') }}</p>
  </div>
</template>
