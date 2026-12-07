import { describe, expect, it } from 'vitest'
import { changesAnyValue } from '../../../src/simulation/utils/changedValues'

describe('changesAnyValue', () => {
  it('sees a new value', () => {
    expect(changesAnyValue({ a: '1' }, { a: '2' })).toBe(true)
  })

  it('ignores the same value and the inputs not given', () => {
    expect(changesAnyValue({ a: '1', b: '2' }, { a: '1' })).toBe(false)
  })

  it('takes an unset value as empty', () => {
    expect(changesAnyValue({ a: '' }, { a: undefined, b: null })).toBe(false)
  })
})
