/**
 * Bill labels and typed-amount parsing for the web's forms. Bill maths (GST, discounts, rounding,
 * totals) is done by the server: see /api/v1/calc and lib/calc.ts.
 */
import type { QuoteResult } from './calc'
export type { QuoteResult }

/** Payment modes offered by the app (app/lib/core/models.dart → paymentModes). */
export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank transfer', 'Cheque', 'Credit', 'Other'] as const

/** GST state codes (IndianStates in gst_service.dart), for pickers and printed bills. */
export const STATE_CODES: Record<string, string> = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana',
  '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland',
  '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand',
  '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu',
  '27': 'Maharashtra', '28': 'Andhra Pradesh', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu',
  '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
  '97': 'Other Territory', '99': 'Centre Jurisdiction',
}

/** Sorted, de-duplicated state names for pickers (Andhra Pradesh appears once). */
export const STATE_NAMES = [...new Set(Object.values(STATE_CODES).filter(name => !['Other Territory', 'Centre Jurisdiction'].includes(name)))].sort((a, b) => a.localeCompare(b))

/** Rupees typed by a person → integer paise. Returns null for blank or invalid input. */
export function rupeesToPaise(value: string) {
  const clean = value.replace(/[,\s₹]/g, '')
  if (!clean) return null
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null
  // At most two decimals, so this only removes floating-point noise (12.34 × 100 = 1233.9999…).
  return Math.round(Number(clean) * 100)
}

/** GST rates offered everywhere a rate is picked (same list as the app's kGstRateChoices). */
export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40] as const
/** "5", "0.25": no trailing zeros, no ".0". */
export const formatRate = (rate: number) => String(Number(rate.toFixed(3)))
