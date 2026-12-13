/** Tally export options and summary; the XML itself is built by the server (/api/v1/reports/tally). */
export type TallyFilter = { from?: string; to?: string; sales: boolean; purchases: boolean; receipts: boolean; payments: boolean; masters: boolean }
export type TallySummary = { sales: number; purchases: number; receipts: number; payments: number; ledgers: number; vouchers: number; xml: string }
