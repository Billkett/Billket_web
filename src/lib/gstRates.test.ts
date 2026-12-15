import { describe, expect, it } from 'vitest'
import { formatRate, GST_RATES } from './billing'
import { computeDemoInvoice } from '../features/marketing/marketingData'

describe('GST rates', () => {
  it('offers the same rates as the app, including 0.25, 3 and 40', () => { expect([...GST_RATES]).toEqual([0, 0.25, 3, 5, 12, 18, 28, 40]) })
  it('shows rates without trailing zeros', () => { expect([0.25, 5, 18, 40].map(formatRate)).toEqual(['0.25', '5', '18', '40']) })
  it('works out decimal-rate tax in paise', () => {
    const result = computeDemoInvoice([{ id: '1', name: 'Rough stone', qty: '1', rate: '1000', gst: 0.25 }], false)
    expect(result.taxable).toBe(100000); expect(result.cgst + result.sgst).toBe(250)
  })
})
