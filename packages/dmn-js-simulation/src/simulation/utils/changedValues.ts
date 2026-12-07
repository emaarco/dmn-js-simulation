import type { RawValue } from '../../domain/model'

/** Whether setting `values` (keyed by input id) changes any of the `current` ones; unset counts as empty. */
export function changesAnyValue(
  current: Readonly<Record<string, RawValue>>,
  values: Readonly<Record<string, RawValue>>,
): boolean {
  return Object.keys(values).some(id => (values[id] ?? '') !== (current[id] ?? ''))
}
