import { describe, it, expect } from 'vitest'
import { untranslated } from '../../../src/ui/utils/translate'

describe('untranslated', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(untranslated('Rules {rules}', { rules: '1, 2' })).toBe('Rules 1, 2')
    expect(untranslated('{policy} hit policy')).toBe('{policy} hit policy')
  })

  it('leaves unclosed braces as they are, in linear time', () => {
    const unclosed = '{'.repeat(100_000)
    expect(untranslated(unclosed)).toBe(unclosed)
  }, 1000)
})
