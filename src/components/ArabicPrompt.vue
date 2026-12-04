<script setup lang="ts">
import { computed } from 'vue'
import { stripHarakatKeepTatweel } from '@/domain/normalize'

const props = withDefaults(
  defineProps<{
    text: string
    transliteration?: string
    translation?: string
    showHarakat?: boolean
    error?: boolean
    label?: string
  }>(),
  {
    transliteration: '',
    translation: '',
    showHarakat: true,
    error: false,
    label: '',
  },
)

const display = computed(() =>
  props.showHarakat ? props.text : stripHarakatKeepTatweel(props.text),
)
</script>

<template>
  <div class="arabic-prompt-block">
    <p class="arabic-prompt__label">{{ label }}</p>
    <p
      class="arabic-prompt"
      :class="{ 'arabic-prompt--error': error }"
      dir="rtl"
      lang="ar"
      aria-live="polite"
    >
      {{ display }}
    </p>
    <p v-if="transliteration" class="arabic-transliteration" lang="ar-Latn">
      {{ transliteration }}
    </p>
    <p v-if="translation" class="arabic-translation">{{ translation }}</p>
  </div>
</template>
