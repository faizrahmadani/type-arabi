<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()

const formattedDate = computed(() =>
  new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }).format(
    new Date('2026-12-04T00:00:00Z'),
  ),
)
</script>

<template>
  <div class="section section--narrow prose">
    <h1>{{ t('changelog.title') }}</h1>
    <p class="muted">{{ t('changelog.subtitle') }}</p>

    <article class="changelog-entry">
      <h2>{{ t('changelog.entries.foundationTitle') }}</h2>
      <p>{{ t('changelog.entries.foundationBody') }}</p>
      <p class="muted">
        <time datetime="2026-12-04">{{ formattedDate }}</time>
      </p>
    </article>
  </div>
</template>
