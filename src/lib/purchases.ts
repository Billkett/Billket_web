/** Purchase bills as the server lists them (/api/v1/lists/purchases), totals included. */
export type PurchaseLine = { productUid?: string | null; name: string; quantity: number; price: number; gstRate: number; unit?: string | null }
export type PurchaseBill = { id: string; uid: string; number: string; supplierName: string; date: string; total: number; paid: number; outstanding: number; status: string; mode: string; notes: string | null; lines: PurchaseLine[] }
export type PurchaseTotals = { subtotal: number; tax: number; total: number }
export type ListedPurchase = PurchaseBill & { totals: PurchaseTotals; lineTotals: PurchaseTotals[] }
