/**
 * Privacy-friendly analytics boundary. No vendor is loaded by default.
 * Set VITE_ANALYTICS=1 and provide a sink (PostHog/Umami) before launch.
 */
export type AnalyticsEvent =
  | 'page_view'
  | 'lesson_start'
  | 'lesson_complete'
  | 'key_introduced'
  | 'key_correct'
  | 'key_error'
  | 'phrase_complete'
  | 'audio_play'
  | 'settings_change'
  | 'feedback_submit'

export interface AnalyticsProps {
  [key: string]: string | number | boolean | null | undefined
}

interface AnalyticsWindow extends Window {
  posthog?: { capture: (event: string, props?: AnalyticsProps) => void }
  dataLayer?: Array<Record<string, unknown>>
}

const enabled = import.meta.env.VITE_ANALYTICS === '1'

export function track(event: AnalyticsEvent, props: AnalyticsProps = {}): void {
  if (!enabled) return
  const payload = { ...props, locale: document.documentElement.lang, at: Date.now() }
  const analyticsWindow = window as AnalyticsWindow

  if (analyticsWindow.posthog) {
    analyticsWindow.posthog.capture(event, payload)
    return
  }
  if (analyticsWindow.dataLayer) {
    analyticsWindow.dataLayer.push({ event, ...payload })
    return
  }
  if (import.meta.env.DEV) console.info('[analytics]', event, payload)
}
