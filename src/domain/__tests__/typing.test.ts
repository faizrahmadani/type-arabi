import { describe, expect, it } from 'vitest'
import { TypingSession } from '@/domain/typing'

describe('TypingSession', () => {
  it('advances on correct keys and completes', () => {
    const session = new TypingSession(['ar:ب', 'ar:ا', 'ar:ب'], 0)
    expect(session.press(['ar:ب'], 1000)).toBe('correct')
    expect(session.press(['ar:ا'], 2000)).toBe('correct')
    expect(session.press(['ar:ب'], 3000)).toBe('complete')
    expect(session.isComplete).toBe(true)
    expect(session.accuracy).toBe(1)
    expect(session.events[0]?.dtMs).toBeNull()
    expect(session.events[1]?.dtMs).toBe(1000)
    expect(session.cpm).toBeGreaterThan(0)
  })

  it('marks a wrong key, stays put, and requires backspace before retrying', () => {
    const session = new TypingSession(['ar:ب', 'ar:ا'], 0)
    expect(session.press(['ar:ت'], 1000)).toBe('wrong')
    expect(session.position).toBe(0)
    expect(session.error).toEqual({ index: 0, expected: 'ar:ب', actual: 'ar:ت' })
    expect(session.press(['ar:ب'], 1200)).toBe('ignored')
    expect(session.backspace()).toBe(true)
    expect(session.error).toBeNull()
    expect(session.press(['ar:ب'], 1400)).toBe('correct')
  })

  it('treats a multi-key macro as one committed group', () => {
    const session = new TypingSession(['ar:ل', 'ar:ا'], 0)
    expect(session.press(['ar:ل', 'ar:ا'], 1000)).toBe('complete')
    expect(session.position).toBe(2)
    session.backspace()
    expect(session.position).toBe(0)
    expect(session.isComplete).toBe(false)
  })

  it('rejects a macro when the target does not contain both letters', () => {
    const session = new TypingSession(['ar:ل'], 0)
    expect(session.press(['ar:ل', 'ar:ا'], 1000)).toBe('wrong')
    expect(session.position).toBe(0)
    expect(session.error).toEqual({ index: 1, expected: '', actual: 'ar:ا' })
    session.backspace()
    expect(session.press(['ar:ل'], 1100)).toBe('complete')
  })

  it('handles backspace at the start and resets cleanly', () => {
    const session = new TypingSession(['ar:ب'], 0)
    expect(session.backspace()).toBe(false)
    session.press(['ar:ب'], 1000)
    expect(session.isComplete).toBe(true)
    session.reset(5000)
    expect(session.position).toBe(0)
    expect(session.events).toHaveLength(0)
    expect(session.isComplete).toBe(false)
  })

  it('never reports NaN for an empty or untouched session', () => {
    const session = new TypingSession([], 0)
    expect(session.accuracy).toBe(0)
    expect(session.cpm).toBe(0)
    expect(session.press(['ar:ب'], 1000)).toBe('ignored')
  })
})
