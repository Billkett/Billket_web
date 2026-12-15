import { describe, expect, it } from 'vitest'
import { chequeLedgerEffect, transfersFromLog } from './banking'
import type { LogRecord } from './syncLog'

describe('bank page helpers', () => {
  it('posts a ledger effect only for pending→cleared and cleared→bounced', () => {
    expect([chequeLedgerEffect('Pending', 'Cleared'), chequeLedgerEffect('Cleared', 'Bounced'), chequeLedgerEffect('Pending', 'Bounced')]).toEqual(['clear', 'bounce', null])
  })
  it('lists transfers newest first from the change log', () => {
    const records = [
      { entity: 'txn_transfer', uid: 't1', op: 'create', timestamp: '', data: { from_account: 'cash', to_account: 'bank:a', to_bank_uid: 'a', amount: 4000, date: '2026-12-01' } },
      { entity: 'txn_transfer', uid: 't2', op: 'create', timestamp: '', data: { from_account: 'bank:a', from_bank_uid: 'a', to_account: 'cash', amount: 100, date: '2026-12-03' } },
    ] as LogRecord[]
    expect(transfersFromLog(records).map(item => item.uid)).toEqual(['t2', 't1'])
  })
})
