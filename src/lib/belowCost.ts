import type { Product } from './model'

export type BelowCostLine = { name: string; unitPrice: number; cost: number }

type LineInput = { product: Pick<Product, 'name' | 'costAverage' | 'purchasePrice'>; price: number | null; discountPercent: number | null; gstRate: number; taxIncluded?: boolean }

/**
 * Lines priced under what the item cost (all in paise per unit). The price is compared after the
 * line discount and without GST; items with no cost recorded are skipped, as in the app.
 */
export function belowCostLines(lines: LineInput[]): BelowCostLine[] {
  const found: BelowCostLine[] = []
  for (const line of lines) {
    const cost = line.product.costAverage || line.product.purchasePrice || 0
    if (!(cost > 0) || line.price === null || line.discountPercent === null) continue
    let unitPrice = line.price * (1 - line.discountPercent / 100)
    if (line.taxIncluded && line.gstRate > 0) unitPrice = unitPrice / (1 + line.gstRate / 100)
    unitPrice = Math.round(unitPrice)
    if (unitPrice < cost) found.push({ name: line.product.name, unitPrice, cost })
  }
  return found
}
