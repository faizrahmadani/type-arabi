import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ArabicPrompt from '@/components/ArabicPrompt.vue'
import VirtualKeyboard from '@/components/VirtualKeyboard.vue'
import { i18n } from '@/i18n'

function mountKeyboard(props: {
  nextKeyId?: string | null
  learned?: readonly string[]
  showLatin?: boolean
  compact?: boolean
}) {
  return mount(VirtualKeyboard, { props, global: { plugins: [i18n] } })
}

describe('VirtualKeyboard', () => {
  it('highlights exactly the next physical key', () => {
    const wrapper = mountKeyboard({
      nextKeyId: 'ar:م',
      learned: ['ar:ا', 'ar:ل', 'ar:م'],
    })
    const active = wrapper.findAll('.keyboard-key.is-active')
    expect(active).toHaveLength(1)
    expect(active[0]?.attributes('aria-label')).toContain('م')
  })

  it('highlights Shift when the next key is a shift variant', () => {
    const wrapper = mountKeyboard({
      nextKeyId: 'ar:أ',
      learned: ['ar:ا', 'ar:أ'],
    })
    expect(wrapper.find('.keyboard-key__shift-badge').exists()).toBe(true)
    expect(wrapper.text()).toContain('Shift + huruf')
  })

  it('highlights the B macro for lam-alef and the space bar', () => {
    const macro = mountKeyboard({ nextKeyId: 'ar:لا' })
    const active = macro.findAll('.keyboard-key.is-active')
    expect(active).toHaveLength(1)
    expect(active[0]?.attributes('aria-label')).toContain('لا')

    const space = mountKeyboard({ nextKeyId: 'space' })
    expect(space.find('.keyboard-key--space').classes()).toContain('is-active')
  })

  it('dims unlearned keys but not before the first lesson', () => {
    const unlearned = mountKeyboard({
      nextKeyId: 'ar:ب',
      learned: ['ar:ا'],
    })
    expect(unlearned.findAll('.keyboard-key.is-dim').length).toBeGreaterThan(0)

    const fresh = mountKeyboard({ nextKeyId: 'ar:ب', learned: [] })
    expect(fresh.findAll('.keyboard-key:not(.is-empty).is-dim')).toHaveLength(0)
  })
})

describe('ArabicPrompt', () => {
  it('renders RTL Arabic with translation and a live region', () => {
    const wrapper = mount(ArabicPrompt, {
      props: {
        text: 'مَرْحَبًا',
        transliteration: 'marḥaban',
        translation: 'halo',
        label: 'Ketik frasa ini',
      },
    })
    const prompt = wrapper.find('.arabic-prompt')
    expect(prompt.attributes('dir')).toBe('rtl')
    expect(prompt.attributes('lang')).toBe('ar')
    expect(prompt.attributes('aria-live')).toBe('polite')
    expect(wrapper.text()).toContain('مَرْحَبًا')
    expect(wrapper.text()).toContain('halo')
  })

  it('hides harakat without changing base letters when disabled', () => {
    const wrapper = mount(ArabicPrompt, {
      props: { text: 'مَرْحَبًا', showHarakat: false },
    })
    expect(wrapper.find('.arabic-prompt').text()).toBe('مرحبا')
  })

  it('keeps tatweel in form prompts when harakat are disabled', () => {
    const wrapper = mount(ArabicPrompt, {
      props: { text: 'بـ', showHarakat: false },
    })
    expect(wrapper.find('.arabic-prompt').text()).toBe('بـ')
  })

  it('exposes an error state', () => {
    const wrapper = mount(ArabicPrompt, { props: { text: 'ب', error: true } })
    expect(wrapper.find('.arabic-prompt').classes()).toContain('arabic-prompt--error')
  })
})
