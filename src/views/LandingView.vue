<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import ArabicPrompt from '@/components/ArabicPrompt.vue'
import VirtualKeyboard from '@/components/VirtualKeyboard.vue'
import { useSettingsStore } from '@/stores/settings'

const { t } = useI18n()
const settingsStore = useSettingsStore()

const features = [
  { key: 'keys', icon: '⌨' },
  { key: 'phrases', icon: '✎' },
  { key: 'adaptive', icon: '◎' },
] as const

const faqs = [
  ['keyboard', ['keyboardQ', 'keyboardA']],
  ['arabic', ['arabicQ', 'arabicA']],
  ['harakat', ['harakatQ', 'harakatA']],
  ['dialect', ['dialectQ', 'dialectA']],
  ['price', ['priceQ', 'priceA']],
  ['mobile', ['mobileQ', 'mobileA']],
] as const
</script>

<template>
  <div class="landing">
    <section class="hero">
      <div class="hero__copy">
        <p class="eyebrow">{{ t('landing.eyebrow') }}</p>
        <h1>{{ t('landing.title') }}</h1>
        <p class="hero__subtitle">{{ t('landing.subtitle') }}</p>
        <p class="hero__intro">{{ t('landing.intro') }}</p>
        <div class="hero__actions">
          <RouterLink
            :to="settingsStore.settings.locale === 'en' ? '/en/lesson' : '/lesson'"
            class="button button--primary button--large"
          >
            {{ t('common.start') }}
          </RouterLink>
          <RouterLink
            :to="settingsStore.settings.locale === 'en' ? '/en/changelog' : '/changelog'"
            class="button button--ghost"
          >
            {{ t('landing.secondary') }}
          </RouterLink>
        </div>
        <p class="hero__caption">{{ t('landing.heroCaption') }}</p>
      </div>

      <div class="hero__demo">
        <div class="demo-card">
          <p class="demo-card__label">{{ t('landing.demoLabel') }}</p>
          <ArabicPrompt
            text="مَرْحَبًا"
            transliteration="marḥaban"
            :translation="t('landing.demoTranslation')"
            :show-harakat="settingsStore.settings.showHarakat"
          />
          <VirtualKeyboard
            next-key-id="ar:م"
            :learned="['ar:ا', 'ar:ل', 'ar:م', 'ar:ي']"
            :show-latin="settingsStore.settings.showLatinKeys"
            compact
          />
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="features-title">
      <h2 id="features-title">{{ t('landing.featuresTitle') }}</h2>
      <div class="feature-grid">
        <article v-for="feature in features" :key="feature.key" class="feature-card">
          <span class="feature-card__icon" aria-hidden="true">{{ feature.icon }}</span>
          <h3>{{ t(`landing.features.${feature.key}Title`) }}</h3>
          <p>{{ t(`landing.features.${feature.key}Body`) }}</p>
        </article>
      </div>
    </section>

    <section class="section section--narrow" aria-labelledby="faq-title">
      <h2 id="faq-title">{{ t('landing.faqTitle') }}</h2>
      <div class="faq-list">
        <details v-for="[key, [question, answer]] in faqs" :key="key" class="faq-item">
          <summary>{{ t(`landing.faq.${question}`) }}</summary>
          <p>{{ t(`landing.faq.${answer}`) }}</p>
        </details>
      </div>
    </section>
  </div>
</template>
