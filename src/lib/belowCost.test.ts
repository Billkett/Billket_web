import { describe, expect, it } from 'vitest'
import { belowCostLines } from './belowCost'

const product = (costAverage?: number, purchasePrice?: number) => ({ name: 'Desktop', costAverage, purchasePrice })
describe('belowCostLines', () => {
  it('flags a price under cost', () => { expect(belowCostLines([{ product: product(100), price: 0, discountPercent: 0, gstRate: 18 }])).toEqual([{ name: 'Desktop', unitPrice: 0, cost: 100 }]) })
  it('applies the discount first', () => { expect(belowCostLines([{ product: product(100), price: 120, discountPercent: 20, gstRate: 0 }])).toHaveLength(1) })
  it('compares GST-inclusive prices without tax', () => {
    expect(belowCostLines([{ product: product(100), price: 118, discountPercent: 0, gstRate: 18, taxIncluded: true }])).toHaveLength(0)
    expect(belowCostLines([{ product: product(100), price: 110, discountPercent: 0, gstRate: 18, taxIncluded: true }])).toHaveLength(1)
  })
  it('skips items with no cost and uses the purchase price when there is no average', () => {
    expect(belowCostLines([{ product: product(), price: 1, discountPercent: 0, gstRate: 0 }])).toHaveLength(0)
    expect(belowCostLines([{ product: product(undefined, 50), price: 10, discountPercent: 0, gstRate: 0 }])).toHaveLength(1)
  })
})
