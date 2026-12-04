/** A tiny recording event bus mirroring the on/off/fire surface the integration uses. */
export function fakeEventBus() {
  const handlers = new Map<string, Set<(...args: unknown[]) => void>>()
  return {
    on(event: string, callback: (...args: unknown[]) => void) {
      handlers.set(event, (handlers.get(event) ?? new Set()).add(callback))
    },
    off(event: string, callback: (...args: unknown[]) => void) {
      handlers.get(event)?.delete(callback)
    },
    fire(event: string, ...args: unknown[]) {
      for (const callback of [...(handlers.get(event) ?? [])]) callback(...args)
    },
  }
}
