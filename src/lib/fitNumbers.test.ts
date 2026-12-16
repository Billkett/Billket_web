import { describe, expect, it } from 'vitest'
import { largestFittingSize } from './fitNumbers'

describe('largestFittingSize', () => {
  it('keeps the normal size when the figure fits', () => { expect(largestFittingSize(26, size => size * 8 <= 300)).toBe(26) })
  it('shrinks a long figure just enough to fit', () => {
    const size = largestFittingSize(26, px => px * 12 <= 240)!
    expect(size).toBeLessThanOrEqual(20); expect(size).toBeGreaterThan(19)
  })
  it('gives up (so the figure is cut with …) when even the smallest size does not fit', () => { expect(largestFittingSize(26, px => px * 40 <= 200)).toBeNull() })
})
