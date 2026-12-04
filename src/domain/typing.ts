export interface TypingError {
  index: number
  expected: string
  actual: string
}

export interface TypingEvent {
  logicalIds: string[]
  correct: boolean
  dtMs: number | null
  at: number
}

export type PressOutcome = 'correct' | 'wrong' | 'ignored' | 'complete'

/**
 * Pure typing state machine. The Vue composable only translates keydown events
 * into logical ids and forwards them here, which keeps matching rules testable.
 */
export class TypingSession {
  readonly targetKeyIds: readonly string[]
  startedAt: number
  private cursor = 0
  private history: number[] = []
  private lastPressAt: number | null = null
  private finishedAt: number | null = null
  error: TypingError | null = null
  readonly events: TypingEvent[] = []

  constructor(targetKeyIds: readonly string[], startedAt = Date.now()) {
    this.targetKeyIds = [...targetKeyIds]
    this.startedAt = startedAt
  }

  get position(): number {
    return this.cursor
  }

  get isComplete(): boolean {
    return this.cursor >= this.targetKeyIds.length
  }

  get nextKeyId(): string | null {
    return this.targetKeyIds[this.cursor] ?? null
  }

  get typedKeyIds(): string[] {
    return this.targetKeyIds.slice(0, this.cursor)
  }

  get correctPresses(): number {
    return this.events.filter((event) => event.correct).length
  }

  get wrongPresses(): number {
    return this.events.filter((event) => !event.correct).length
  }

  get accuracy(): number {
    const total = this.correctPresses + this.wrongPresses
    return total === 0 ? 0 : this.correctPresses / total
  }

  get completedAt(): number | null {
    return this.finishedAt
  }

  get charactersTyped(): number {
    return this.typedKeyIds.filter((keyId) => keyId !== 'space').length
  }

  get cpm(): number {
    const ended = this.finishedAt ?? this.lastPressAt
    if (ended === null || ended <= this.startedAt || this.charactersTyped === 0) return 0
    return Math.round((this.charactersTyped / (ended - this.startedAt)) * 60_000)
  }

  press(logicalIds: readonly string[], at = Date.now()): PressOutcome {
    if (this.isComplete) return 'ignored'
    if (this.error !== null) return 'ignored'
    if (logicalIds.length === 0) return 'ignored'

    const expected = this.targetKeyIds.slice(this.cursor, this.cursor + logicalIds.length)
    const matches =
      expected.length === logicalIds.length &&
      expected.every((keyId, index) => keyId === logicalIds[index])

    const dtMs = this.lastPressAt === null ? null : Math.max(0, at - this.lastPressAt)
    this.lastPressAt = at

    if (!matches) {
      const length = Math.max(expected.length, logicalIds.length)
      let mismatch = 0
      for (let index = 0; index < length; index += 1) {
        if (expected[index] !== logicalIds[index]) {
          mismatch = index
          break
        }
      }
      this.error = {
        index: this.cursor + mismatch,
        expected: expected[mismatch] ?? '',
        actual: logicalIds[mismatch] ?? '',
      }
      this.events.push({ logicalIds: [...logicalIds], correct: false, dtMs, at })
      return 'wrong'
    }

    this.cursor += logicalIds.length
    this.history.push(logicalIds.length)
    this.events.push({ logicalIds: [...logicalIds], correct: true, dtMs, at })

    if (this.isComplete) {
      this.finishedAt = at
      return 'complete'
    }
    return 'correct'
  }

  backspace(): boolean {
    if (this.error !== null) {
      this.error = null
      return true
    }
    const lastGroup = this.history.pop()
    if (lastGroup === undefined) return false
    this.cursor = Math.max(0, this.cursor - lastGroup)
    this.finishedAt = null
    return true
  }

  reset(at = Date.now()): void {
    this.cursor = 0
    this.history = []
    this.lastPressAt = null
    this.finishedAt = null
    this.error = null
    this.startedAt = at
    this.events.length = 0
  }
}
