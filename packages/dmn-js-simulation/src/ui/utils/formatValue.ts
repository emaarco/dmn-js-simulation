import { temporalToIso } from '../../domain/utils/feel'

/** Render a FEEL/JS value for display in the result bar. Never throws. */
export function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '–'
  if (typeof value === 'string') return value
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '–'
  if (typeof value === 'boolean' || typeof value === 'bigint') return String(value)
  if (value instanceof Date) return value.toISOString()
  // FEEL temporals (date/time/duration) render as bare ISO — prefer it over
  // the quoted JSON form.
  const iso = temporalToIso(value)
  if (iso !== null) return iso
  try {
    // Functions/symbols make JSON.stringify return undefined; circular refs throw.
    const json = JSON.stringify(value)
    return typeof json === 'string' ? json : '–'
  } catch {
    return '–'
  }
}

/** A value as a literal next to its name (`dish = "Steak"`): a string in quotes, anything else as `formatValue`. */
export function formatLiteral(value: unknown): string {
  return typeof value === 'string' ? JSON.stringify(value) : formatValue(value)
}
