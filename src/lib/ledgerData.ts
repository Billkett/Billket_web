import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, businessQueryKey } from './api'
import { useSyncLog, type LogRecord } from './syncLog'

const flagOn = (value: unknown) => value === 1 || value === true || value === '1' || value === 'true'

/**
 * Uids a phone (or this browser) marked inactive — deleted parties and items. The server does not keep the
 * flag from synced records, so the change log is the source, like on a second phone.
 */
export function inactiveUids(records: LogRecord[] | undefined, ...entities: string[]) {
  const wanted = new Set(entities)
  return new Set((records ?? []).filter(record => wanted.has(record.entity) && flagOn(record.data.inactive)).map(record => record.uid))
}

/** Money in and out for the bank page: payments as the server lists them (paid-at-billing included), expenses and the change log. */
export function useBusinessLedger(businessId: string) {
  const key = (resource: string) => businessQueryKey(businessId, resource)
  const payments = useQuery({ queryKey: key('payment-list'), queryFn: api.paymentList, staleTime: 30_000 })
  const expenses = useQuery({ queryKey: key('expenses'), queryFn: api.expenses, staleTime: 30_000 })
  const log = useSyncLog(businessId)
  const loading = payments.isLoading || expenses.isLoading || log.isLoading
  const data = useMemo(() => ({ payments: payments.data ?? [], expenses: expenses.data ?? [], records: log.data?.records ?? [] }), [payments.data, expenses.data, log.data])
  return { loading, data, log }
}
