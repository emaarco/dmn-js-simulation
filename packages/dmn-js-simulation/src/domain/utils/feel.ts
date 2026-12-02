/**
 * Thin adapter around the `feelin` FEEL engine — the single place that imports
 * `feelin`. Isolates value coercion and the two FEEL operations a decision table
 * needs (unary tests for input cells, expressions for output cells) so the rest
 * of the code never touches the engine directly.
 */

import { unaryTest, evaluate, parseUnaryTests, FeelDate, FeelDateTime, FeelDuration, FeelTime } from 'feelin'
import type { RawValue } from '../model'
import { classifyType, type DmnTypeKind } from './dmnType'

/** Temporal type kinds → the FEEL constructor that parses their literal form. */
const TEMPORAL_CONSTRUCTORS: Partial<Record<DmnTypeKind, string>> = {
  date: 'date',
  time: 'time',
  dateTime: 'date and time',
  duration: 'duration',
}

/** Coerce a raw form value into the JS type its DMN typeRef implies. */
export function coerceValue(raw: RawValue, typeRef: string): unknown {
  if (raw === undefined || raw === null) return undefined
  // Treat a blank / whitespace-only string as "missing" (Number('  ') is 0).
  if (typeof raw === 'string' && raw.trim() === '') return undefined

  const kind = classifyType(typeRef)
  if (kind === 'number') {
    const n = Number(raw)
    return Number.isNaN(n) ? undefined : n
  }
  if (kind === 'boolean') {
    return raw === true || raw === 'true'
  }
  const constructor = TEMPORAL_CONSTRUCTORS[kind]
  if (constructor) {
    // Parse the raw literal into a real FEEL temporal via its constructor so
    // temporal unary tests (e.g. `< date("2020-01-01")`) compare like-typed
    // values; `?` is then bound to the parsed temporal, not the raw string.
    const parsed = evaluateExpression(`${constructor}(value)`, { value: String(raw) })
    return parsed ?? undefined
  }
  return String(raw)
}

/**
 * Read a string as the type of the column that compares it: `'25'` in a number
 * column is 25, `'true'` in a boolean column is true. A string that doesn't read
 * as the column's type (`'abc'` for a number, `'no'` for a boolean) is missing
 * (`undefined`), as in the decision table's form. Any string in a string column
 * stays as it is.
 */
export function readStringAsType(value: string, typeRef: string): unknown {
  const kind = classifyType(typeRef)
  if (kind === 'string') return value
  if (kind === 'boolean') {
    if (value === 'true') return true
    if (value === 'false') return false
    return undefined
  }
  return coerceValue(value, typeRef)
}

/**
 * Evaluate a FEEL unary test against a value (bound to `?`).
 * Returns false on any parse/evaluation error rather than throwing.
 */
export function evaluateUnaryTest(text: string, value: unknown): boolean {
  try {
    return unaryTest(text, { '?': value }).value === true
  } catch {
    return false
  }
}

/**
 * Evaluate a FEEL expression against a context.
 * Returns null on any parse/evaluation error rather than throwing.
 */
export function evaluateExpression(text: string, context: Record<string, unknown>): unknown {
  try {
    return evaluate(text, context).value
  } catch {
    return null
  }
}

/**
 * The strings a FEEL unary test lists as plain values: `"a","b"` gives
 * `['a', 'b']`. Strings in a `not(...)`, a comparison, a range or an
 * expression give none, and so does text that isn't a valid unary test.
 */
export function listedStrings(unaryTests: string): string[] {
  const tree = parseUnaryTests(unaryTests, {}, undefined)
  let isValid = true
  tree.iterate({
    enter: node => {
      if (node.type.isError) isValid = false
    },
  })
  const root = tree.topNode
  if (!isValid || root.getChild('not')) return []

  const tests = root.getChild('PositiveUnaryTests')?.getChildren('PositiveUnaryTest') ?? []
  return tests.flatMap(test => {
    const literal = test.firstChild
    const isPlainString = literal?.name === 'StringLiteral' && literal.nextSibling === null
    if (!isPlainString) return []
    const value = evaluateExpression(unaryTests.slice(literal.from, literal.to), {})
    return typeof value === 'string' ? [value] : []
  })
}

/** The ISO 8601 form of a FEEL temporal (date, time, date and time, duration), or null for any other value. */
export function temporalToIso(value: unknown): string | null {
  const isTemporal =
    value instanceof FeelDate ||
    value instanceof FeelDateTime ||
    value instanceof FeelTime ||
    value instanceof FeelDuration
  return isTemporal ? value.toString() : null
}
