import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { DocKind, DraftLine } from './documents'
import type { PurchaseTotals } from './purchases'

/**
 * Bill maths comes from the server (/api/v1/calc), so the web and the server can never disagree on
 * GST, discounts or rounding. The forms ask while someone types (a moment after they stop) and ask once
 * more on save, and the saved bill carries exactly the server's figures. Money is integer paise.
 */
export type LineCalcResult = { quantity: number; price: number; lineTotal: number; discount: number; taxable: number; tax: number; gstRate: number; taxIncluded: boolean }
export type QuoteResult = {
  lines: LineCalcResult[]; subtotal: number; itemDiscount: number; invoiceDiscount: number; taxable: number
  cgst: number; sgst: number; igst: number; cess: number; roundOff: number; total: number; intraState: boolean
  chargesSubtotal: number; chargesTax: number; tcsTotal: number
}
export type DocLineTotals = DraftLine & { gross: number; discount: number; taxable: number; tax: number }
export type DocTotals = { lines: DocLineTotals[]; subtotal: number; discount: number; taxable: number; tax: number; cgst: number; sgst: number; igst: number; total: number; interState: boolean }

export type InvoiceCalc = {
  op: 'invoice'
  lines: { quantity: number; price: number; discountPercent: number; gstRate: number; taxIncluded: boolean }[]
  invoiceDiscount: { type: '' | 'percent' | 'flat'; value: number }
  gstEnabled: boolean; businessTaxRegistered: boolean; businessState: string | null; customerState: string | null
  intraStateOverride: boolean | null; amountPaid: number
}
export type DocumentCalc = { op: 'document'; kind: DocKind; gst: boolean; businessState: string | null; partyState: string | null; lines: DraftLine[] }
export type PurchaseCalc = { op: 'purchase'; lines: { quantity: number; price: number; gstRate: number }[]; amountPaid: number }
export type AllocateCalc = { op: 'allocate'; amount: number; bills: { id: string; outstanding: number }[] }

export type InvoiceCalcResult = { quote: QuoteResult; status: string; balance: number; sameState: boolean }
export type DocumentCalcResult = { totals: DocTotals; items: Record<string, unknown>[] }
export type PurchaseCalcResult = { totals: PurchaseTotals; lines: number[]; balance: number }
export type AllocateCalcResult = { allocations: { id: string; amount: number }[]; advance: number }

type CalcResult<T> = T extends InvoiceCalc ? InvoiceCalcResult : T extends DocumentCalc ? DocumentCalcResult : T extends PurchaseCalc ? PurchaseCalcResult : AllocateCalcResult

export function calc<T extends InvoiceCalc | DocumentCalc | PurchaseCalc | AllocateCalc>(input: T): Promise<CalcResult<T>> {
  return api.calc(input) as Promise<CalcResult<T>>
}

/**
 * Figures for what is on screen. `input` null means "nothing to work out yet" (no lines, or a typing error).
 * `current` is true once the figures shown are for exactly the current input.
 */
export function useCalc<T extends InvoiceCalc | DocumentCalc | PurchaseCalc | AllocateCalc>(input: T | null, delay = 250) {
  const key = input ? JSON.stringify(input) : null
  const [settled, setSettled] = useState(key)
  useEffect(() => {
    if (key === settled) return
    const id = window.setTimeout(() => setSettled(key), key && settled ? delay : 0)
    return () => window.clearTimeout(id)
  }, [key, settled, delay])
  const query = useQuery({
    queryKey: ['calc', settled],
    queryFn: () => calc(JSON.parse(settled!) as T),
    enabled: !!settled,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 120_000,
    retry: 1,
  })
  const data = key ? query.data : undefined
  return { data, current: !!key && key === settled && !query.isPlaceholderData && query.isSuccess, failed: query.isError && !!key }
}
