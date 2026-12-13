/**
 * Report periods, CSV export and the shapes of the reports the server builds (/api/v1/reports/:id).
 * No report maths happens in the browser.
 */
export type Range = { from: string; to: string }
export type Preset = 'today' | 'week' | 'month' | 'last_month' | 'quarter' | 'fy' | 'year' | 'custom'

const iso = (date: Date) => date.toISOString().slice(0, 10)

/** Calendar ranges in India time. The financial year starts on 1 April. */
export function presetRange(preset: Exclude<Preset, 'custom'>, now = new Date()): Range {
  const ist = new Date(now.getTime() + 330 * 60_000)
  const y = ist.getUTCFullYear(), m = ist.getUTCMonth(), d = ist.getUTCDate()
  const today = iso(new Date(Date.UTC(y, m, d)))
  switch (preset) {
    case 'today': return { from: today, to: today }
    case 'week': { const offset = (ist.getUTCDay() + 6) % 7; return { from: iso(new Date(Date.UTC(y, m, d - offset))), to: today } }
    case 'month': return { from: iso(new Date(Date.UTC(y, m, 1))), to: today }
    case 'last_month': return { from: iso(new Date(Date.UTC(y, m - 1, 1))), to: iso(new Date(Date.UTC(y, m, 0))) }
    case 'quarter': { const q = Math.floor(m / 3) * 3; return { from: iso(new Date(Date.UTC(y, q, 1))), to: today } }
    case 'fy': { const start = m >= 3 ? y : y - 1; return { from: `${start}-04-01`, to: today } }
    case 'year': return { from: `${y}-01-01`, to: today }
  }
}

/** Comma-separated values with a header row, quoted for spreadsheets. */
export function toCsv(header: string[], rows: (string | number)[][]) {
  const cell = (value: string | number) => { const text = String(value); return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text }
  return [header, ...rows].map(row => row.map(cell).join(',')).join('\r\n')
}

export type ProfitAndLoss = { grossSales: number; salesReturn: number; netSales: number; cogs: number; grossProfit: number; expenses: [string, number][]; totalExpenses: number; netProfit: number; taxCollected: number; purchases: number; collected: number }
export type SalesSummaryRow = { date: string; count: number; taxable: number; tax: number; total: number; received: number }
export type SalesSummary = { days: SalesSummaryRow[]; items: { name: string; quantity: number; revenue: number }[] }
export type GstSummary = { outputTaxable: number; outputCgst: number; outputSgst: number; outputIgst: number; outputTax: number; inputTaxable: number; inputTax: number; inputCgst: number; inputSgst: number; netCgst: number; netSgst: number; netIgst: number; netPayable: number; invoices: number; b2b: number; b2c: number; creditNoteTax: number }
export type HsnRow = { hsn: string; description: string; unit: string; quantity: number; taxable: number; rate: number; cgst: number; sgst: number; igst: number; total: number }
export type Gstr1Row = { number: string; date: string; party: string; gstin: string; placeOfSupply: string; taxable: number; rate: string; cgst: number; sgst: number; igst: number; total: number }
export type Gstr2bRow = { id: string; number: string; date: string; supplier: string; gstin: string; phone: string; value: number; taxable: number; igst: number; cgst: number; sgst: number; eligible: boolean; matched: boolean }
export type DayBookEntry = { date: string; kind: string; reference: string; party: string; moneyIn: number; moneyOut: number; amount: number }
export type StatementLine = { date: string; particulars: string; reference: string; debit: number; credit: number; balance: number }
export type PartyStatement = { opening: number; lines: StatementLine[]; closing: number; totalDebit: number; totalCredit: number }
export type StockRow = { name: string; sku: string; unit: string; stock: number; cost: number; value: number; saleValue: number; status: 'out' | 'low' | 'ok' }
export type StockSummary = { rows: StockRow[]; value: number; saleValue: number; low: number; out: number }
export type CashFlow = { openingCash: number; openingBank: number; inCash: number; inBank: number; outCash: number; outBank: number; opening: number; moneyIn: number; moneyOut: number; closing: number; closingCash: number; closingBank: number; months: { month: string; moneyIn: number; moneyOut: number }[] }
export type BalanceSheet = { cash: number; bank: number; receivables: number; stock: number; totalAssets: number; payables: number; totalLiabilities: number; equity: number }
export type BillProfitRow = { id: string; number: string; date: string; customer: string; sale: number; cost: number; profit: number }
