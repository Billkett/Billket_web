/** Reminders come from the server (/api/v1/reports/reminders). */
export type DueAlert = { kind: 'expiry' | 'payment'; key: string; title: string; detail: string; days: number; invoiceId?: string; customerId?: string | null; amount?: number }

/** Same set of reminders → same fingerprint, so a dismissed list stays dismissed until something new is due. */
export function dueAlertFingerprint(items: DueAlert[]) { return items.map(item => item.key).sort().join('|') }
