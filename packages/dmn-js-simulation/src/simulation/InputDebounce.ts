/** When a simulation evaluates: on an explicit run, or by itself once the input pauses. */
export type EvaluateOn = 'run' | 'input'

const PAUSE_MS = 150

/** Runs a callback once input has paused, so evaluating as you type runs once per burst of keystrokes. */
export class InputDebounce {
  private pending: ReturnType<typeof setTimeout> | undefined

  constructor(private readonly callback: () => void) {}

  schedule(): void {
    this.cancel()
    this.pending = setTimeout(() => {
      this.pending = undefined
      this.callback()
    }, PAUSE_MS)
  }

  isPending(): boolean {
    return this.pending !== undefined
  }

  cancel(): void {
    if (this.pending === undefined) return
    clearTimeout(this.pending)
    this.pending = undefined
  }
}
