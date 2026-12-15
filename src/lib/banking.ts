/**
 * Bank page helpers. Cash and bank balances are worked out by the server (backend/src/reportlib/banking.ts),
 * so every device shows the same figures; only the transfer list and cheque rules live here.
 */
import type { LogRecord } from './syncLog'

export type Transfer = { uid: string; kind: string; from: string; to: string; fromBankUid: string | null; toBankUid: string | null; amount: number; date: string; note: string }
export type AccountRef = 'cash' | 'bank' | `bank:${string}`

export function transfersFromLog(records: LogRecord[] = []): Transfer[] {
  return records.filter(record => record.entity === 'txn_transfer').map(record => {
    const d = record.data
    return { uid: record.uid, kind: String(d.kind ?? 'generic'), from: String(d.from_account ?? 'cash'), to: String(d.to_account ?? 'cash'), fromBankUid: (d.from_bank_uid as string) ?? null, toBankUid: (d.to_bank_uid as string) ?? null, amount: Number(d.amount) || 0, date: String(d.date ?? '').slice(0, 10), note: String(d.note ?? '') }
  }).sort((a, b) => b.date.localeCompare(a.date))
}


/** The ledger effect phones post when a cheque's status changes (Repository.updateChequeStatus). */
export function chequeLedgerEffect(oldStatus: string, newStatus: string): 'clear' | 'bounce' | null {
  const from = oldStatus.toLowerCase(), to = newStatus.toLowerCase()
  if (from === 'pending' && to === 'cleared') return 'clear'
  if (from === 'cleared' && to === 'bounced') return 'bounce'
  return null
}
