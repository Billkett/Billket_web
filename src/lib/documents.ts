/**
 * Estimates, orders, challans, purchase orders and credit/debit notes: their labels and record shapes.
 * The server lists them (/api/v1/lists/documents) and does their maths (/api/v1/calc).
 */
export type DocKind = 'quotation' | 'sales_order' | 'challan' | 'purchase_order' | 'credit_note' | 'debit_note'
export type DocLine = { productUid?: string | null; name: string; hsn?: string | null; unit?: string | null; quantity: number; price: number; gstRate: number; discount: number; discountPercent: number; taxable: number; tax: number }
export type Doc = {
  kind: DocKind; uid: string; number: string; date: string; status: string; partyUid?: string | null; partyName: string
  subtotal: number; discount: number; taxable: number; cgst: number; sgst: number; igst: number; tax: number; total: number
  notes?: string | null; secondDate?: string | null; isProforma?: boolean; address?: string | null; transport?: string | null; vehicleNo?: string | null
  invoiceUid?: string | null; invoiceNumber?: string | null; reason?: string | null; billingAddress?: string | null; phone?: string | null; gstin?: string | null
  lines: DocLine[]; raw: Record<string, unknown>; updatedAt: string
}

export type DocConfig = {
  kind: DocKind; entity: string; prefix: string; party: 'customer' | 'supplier'; title: string; plural: string; short: string
  newStatus: string; statuses: string[]; secondDate?: { key: string; label: string }; gst: boolean; convertsTo?: 'invoice' | 'purchase'
}

export const DOC_CONFIG: Record<DocKind, DocConfig> = {
  quotation: { kind: 'quotation', entity: 'txn_quotation', prefix: 'EST', party: 'customer', title: 'Estimate', plural: 'Estimates & quotations', short: 'Estimate', newStatus: 'Open', statuses: ['Open', 'Converted'], secondDate: { key: 'expiry_date', label: 'Valid until' }, gst: true, convertsTo: 'invoice' },
  sales_order: { kind: 'sales_order', entity: 'txn_sales_order', prefix: 'SO', party: 'customer', title: 'Sales order', plural: 'Sales orders', short: 'Order', newStatus: 'Pending', statuses: ['Pending', 'Converted'], secondDate: { key: 'due_date', label: 'Due date' }, gst: true, convertsTo: 'invoice' },
  challan: { kind: 'challan', entity: 'txn_challan', prefix: 'DC', party: 'customer', title: 'Delivery challan', plural: 'Delivery challans', short: 'Challan', newStatus: 'Pending', statuses: ['Pending', 'Converted'], gst: false, convertsTo: 'invoice' },
  purchase_order: { kind: 'purchase_order', entity: 'txn_purchase_order', prefix: 'PO', party: 'supplier', title: 'Purchase order', plural: 'Purchase orders', short: 'PO', newStatus: 'Draft', statuses: ['Draft', 'Converted'], secondDate: { key: 'expected_date', label: 'Expected by' }, gst: true, convertsTo: 'purchase' },
  credit_note: { kind: 'credit_note', entity: 'txn_return', prefix: 'CN', party: 'customer', title: 'Credit note', plural: 'Sales returns', short: 'Credit note', newStatus: 'Finalized', statuses: ['Finalized'], gst: true },
  debit_note: { kind: 'debit_note', entity: 'txn_return', prefix: 'DN', party: 'supplier', title: 'Debit note', plural: 'Purchase returns', short: 'Debit note', newStatus: 'Finalized', statuses: ['Finalized'], gst: true },
}

/** A line as the builder edits it (money in paise). */
export type DraftLine = { productUid: string | null; name: string; hsn?: string | null; unit?: string | null; quantity: number; price: number; gstRate: number; discountPercent: number }

/** A document as the server lists it, with its lines ready for the builder or for converting to a bill. */
export type ListedDoc = Doc & { draftLines: DraftLine[]; lineAmounts: number[]; taxableValue: number }
