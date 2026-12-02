import { describe, it, expect } from 'vitest'
import {
  coerceValue,
  evaluateExpression,
  evaluateUnaryTest,
  listedStrings,
  readStringAsType,
  temporalToIso,
} from '../../../src/domain/utils/feel'

describe('coerceValue', () => {
  it('coerces numeric types to numbers', () => {
    expect(coerceValue('8', 'integer')).toBe(8)
    expect(coerceValue('3.5', 'double')).toBe(3.5)
  })

  it('coerces booleans', () => {
    expect(coerceValue('true', 'boolean')).toBe(true)
    expect(coerceValue('false', 'boolean')).toBe(false)
  })

  it('passes strings through', () => {
    expect(coerceValue('Fall', 'string')).toBe('Fall')
  })

  it('returns undefined for empty or non-numeric-in-numeric-column input', () => {
    expect(coerceValue('', 'integer')).toBeUndefined()
    expect(coerceValue(null, 'string')).toBeUndefined()
    expect(coerceValue('abc', 'integer')).toBeUndefined()
  })

  it('treats a whitespace-only numeric input as missing (not 0)', () => {
    expect(coerceValue('   ', 'integer')).toBeUndefined()
    expect(coerceValue('\t', 'string')).toBeUndefined()
  })

  it('parses temporal typeRefs into real FEEL temporals', () => {
    const date = coerceValue('2020-01-01', 'date')
    expect(temporalToIso(date)).toBe('2020-01-01')

    const dateTime = coerceValue('2020-01-01T10:00:00', 'dateTime')
    expect(temporalToIso(dateTime)).toBe('2020-01-01T10:00:00')

    // A real FEEL temporal compares like-typed in a unary test.
    expect(evaluateUnaryTest('< date("2020-06-01")', date)).toBe(true)
    expect(evaluateUnaryTest('> date("2020-06-01")', date)).toBe(false)
  })

  it('returns undefined for an unparseable temporal value', () => {
    expect(coerceValue('not-a-date', 'date')).toBeUndefined()
  })
})

describe('evaluateUnaryTest', () => {
  it('matches string and numeric unary tests', () => {
    expect(evaluateUnaryTest('"Fall"', 'Fall')).toBe(true)
    expect(evaluateUnaryTest('"Fall"', 'Winter')).toBe(false)
    expect(evaluateUnaryTest('<= 8', 5)).toBe(true)
    expect(evaluateUnaryTest('<= 8', 9)).toBe(false)
    expect(evaluateUnaryTest('[1..10]', 5)).toBe(true)
  })

  it('returns false instead of throwing on invalid FEEL', () => {
    expect(evaluateUnaryTest('', 5)).toBe(false)
    expect(evaluateUnaryTest('<<<', 5)).toBe(false)
  })
})

describe('evaluateExpression', () => {
  it('evaluates FEEL literals and context references', () => {
    expect(evaluateExpression('"Spareribs"', {})).toBe('Spareribs')
    expect(evaluateExpression('1 + 1', {})).toBe(2)
    expect(evaluateExpression('Season', { Season: 'Fall' })).toBe('Fall')
  })

  it('returns null instead of throwing on invalid FEEL', () => {
    expect(evaluateExpression('@@@', {})).toBeNull()
  })
})

describe('readStringAsType', () => {
  it.each([
    ['25', 'integer', 25],
    ['2.5', 'double', 2.5],
    ['true', 'boolean', true],
    ['false', 'boolean', false],
  ])('reads %j in a %s column as %j', (value, typeRef, expected) => {
    expect(readStringAsType(value, typeRef)).toBe(expected)
  })

  it('reads a date string in a date column as a FEEL date', () => {
    expect(evaluateUnaryTest('< date("2027-01-01")', readStringAsType('2026-12-02', 'date'))).toBe(true)
  })

  it.each([
    ['', 'string'],
    ['25', 'string'],
    ['25', 'Any'],
  ])('keeps %j in a %s column as it is', (value, typeRef) => {
    expect(readStringAsType(value, typeRef)).toBe(value)
  })

  it.each([
    ['abc', 'integer'],
    ['', 'integer'],
    ['no', 'boolean'],
    ['TRUE', 'boolean'],
    ['not a date', 'date'],
  ])('reads %j in a %s column as missing', (value, typeRef) => {
    expect(readStringAsType(value, typeRef)).toBeUndefined()
  })
})

describe('listedStrings', () => {
  it('reads each string of a comma list', () => {
    expect(listedStrings('"9100","6111","6112","6110"')).toEqual(['9100', '6111', '6112', '6110'])
    expect(listedStrings('"Fall"')).toEqual(['Fall'])
  })

  it('keeps a comma or an escaped quote inside a string', () => {
    expect(listedStrings('"a,b","c"')).toEqual(['a,b', 'c'])
    expect(listedStrings('"say \\"hi\\""')).toEqual(['say "hi"'])
  })

  it.each([
    ['a negated list', 'not("x","y")'],
    ['a comparison', '< "x"'],
    ['a range', '["a".."c"]'],
    ['an expression', '"a" + "b"'],
    ['a number', '5'],
    ['a wildcard', '-'],
    ['an empty cell', ''],
    ['invalid FEEL', '"x",'],
  ])('lists nothing for %s', (_, unaryTests) => {
    expect(listedStrings(unaryTests)).toEqual([])
  })
})
