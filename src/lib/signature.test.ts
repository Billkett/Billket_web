import { describe, expect, it } from 'vitest'
import { cropRect, lightToTransparent } from './signature'

describe('signature crop', () => {
  const start = { x: 0.2, y: 0.2, w: 0.4, h: 0.3 }
  it('moves the box but keeps it inside the picture', () => {
    expect(cropRect(start, 'move', 0.1, 0.1)).toEqual({ x: 0.30000000000000004, y: 0.30000000000000004, w: 0.4, h: 0.3 })
    const edge = cropRect(start, 'move', 5, 5)
    expect(edge.x + edge.w).toBeCloseTo(1); expect(edge.y + edge.h).toBeCloseTo(1)
    expect(cropRect(start, 'move', -5, -5)).toMatchObject({ x: 0, y: 0 })
  })
  it('resizes from a corner and never gets smaller than a few percent or leaves the picture', () => {
    const grown = cropRect(start, 'se', 0.2, 0.1)
    expect(grown.w).toBeCloseTo(0.6); expect(grown.h).toBeCloseTo(0.4)
    expect(cropRect(start, 'se', -5, -5).w).toBeCloseTo(0.08)
    expect(cropRect(start, 'nw', -5, -5)).toMatchObject({ x: 0, y: 0 })
  })
  it('turns paper into see-through and keeps dark ink solid', () => {
    const pixels = new Uint8ClampedArray([255, 255, 255, 255, 10, 10, 60, 255, 170, 170, 170, 255])
    lightToTransparent(pixels)
    expect(pixels[3]).toBe(0); expect(pixels[7]).toBe(255)
    expect(pixels[11]).toBeGreaterThan(0); expect(pixels[11]).toBeLessThan(255)
  })
})
