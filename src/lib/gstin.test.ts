import { describe, expect, it } from 'vitest'
import { isValidGstin } from './gstin'

describe('GST number check', () => {
  it('accepts a well-formed number in any case', () => { expect(isValidGstin('29ABCDE1234F1Z5')).toBe(true); expect(isValidGstin(' 29abcde1234f1z5 ')).toBe(true) })
  it('refuses short, long and wrongly shaped numbers', () => { for (const bad of ['', '29ABCDE1234F1Z', '29ABCDE1234F1Z55', 'ABCDEFGHIJKLMNO', '29ABCDE1234F1X5']) expect(isValidGstin(bad)).toBe(false) })
})
