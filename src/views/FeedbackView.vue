<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { track } from '@/lib/analytics'

const { t, locale } = useI18n()
const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '')

const form = reactive({
  message: '',
  email: '',
  rating: 5,
  website: '',
})
const state = ref<'idle' | 'sending' | 'success' | 'error'>('idle')
const validation = ref('')

const configured = computed(() => Boolean(apiBase))

async function submit(): Promise<void> {
  if (state.value === 'sending') return
  validation.value = ''
  if (form.message.trim().length < 3) {
    validation.value = t('feedback.required')
    return
  }
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    validation.value = t('feedback.emailInvalid')
    return
  }
  if (!apiBase) {
    validation.value = t('feedback.offline')
    return
  }

  state.value = 'sending'
  try {
    const response = await fetch(`${apiBase}/api/v1/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: form.message.trim(),
        email: form.email.trim() || null,
        rating: form.rating,
        locale: locale.value,
        page: window.location.pathname,
        website: form.website,
      }),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    state.value = 'success'
    track('feedback_submit', { rating: form.rating })
    form.message = ''
  } catch {
    state.value = 'error'
  }
}
</script>

<template>
  <div class="section section--narrow prose">
    <h1>{{ t('feedback.title') }}</h1>
    <p class="muted">{{ t('feedback.subtitle') }}</p>

    <p v-if="!configured" class="notice">
      {{ t('feedback.offline') }}
      <a href="mailto:feedback@typearabi.com">feedback@typearabi.com</a>
    </p>

    <form class="feedback-form" @submit.prevent="submit">
      <label>
        <span>{{ t('feedback.message') }}</span>
        <textarea
          v-model="form.message"
          rows="6"
          :placeholder="t('feedback.messagePlaceholder')"
          required
          minlength="3"
          maxlength="2000"
        ></textarea>
      </label>

      <label>
        <span>{{ t('feedback.email') }}</span>
        <input v-model="form.email" type="email" autocomplete="email" />
      </label>

      <label>
        <span>{{ t('feedback.rating') }}: {{ form.rating }}/5</span>
        <input v-model.number="form.rating" type="range" min="1" max="5" step="1" />
      </label>

      <label class="honeypot" aria-hidden="true">
        <span>Website</span>
        <input v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
      </label>

      <p class="muted">{{ t('feedback.privacy') }}</p>
      <p v-if="validation" class="error-message" aria-live="assertive">{{ validation }}</p>
      <p v-if="state === 'error'" class="error-message" aria-live="assertive">
        {{ t('feedback.error') }}
      </p>
      <p v-if="state === 'success'" class="success-message" aria-live="polite">
        {{ t('feedback.success') }}
      </p>

      <button type="submit" class="button button--primary" :disabled="state === 'sending'">
        {{ state === 'sending' ? t('feedback.sending') : t('feedback.submit') }}
      </button>
    </form>
  </div>
</template>
