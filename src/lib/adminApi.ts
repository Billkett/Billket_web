import { API_BASE_URL } from './api'

/**
 * Admin panel API. The address is not /api/v1/admin: it is /api/v1/<VITE_ADMIN_API_PREFIX>, kept out of
 * the public docs. Hiding it is one layer only; sign-in, the admin role, the IP list and rate limits on the
 * server are what protect it.
 */
export const ADMIN_PANEL_PATH = ((import.meta.env.VITE_ADMIN_PANEL_PATH as string | undefined) || '/biswa/dmr/76299').replace(/\/+$/, '')
const PREFIX = ((import.meta.env.VITE_ADMIN_API_PREFIX as string | undefined) || 'ops/76299').replace(/^\/+|\/+$/g, '')
const base = () => `${API_BASE_URL}/api/v1/${PREFIX}`
const TOKEN_KEY = 'billket.admin.token'

export const adminToken = () => { try { return sessionStorage.getItem(TOKEN_KEY) } catch { return null } }
export const setAdminToken = (token: string | null) => { try { if (token) sessionStorage.setItem(TOKEN_KEY, token); else sessionStorage.removeItem(TOKEN_KEY) } catch { /* private mode */ } }

export class AdminError extends Error {
  status: number
  constructor(message: string, status: number) { super(message); this.status = status }
}

async function call(path: string, init: RequestInit = {}) {
  const token = adminToken()
  const response = await fetch(`${base()}${path}`, { ...init, headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } })
  if (response.status === 401 && token) { setAdminToken(null); window.dispatchEvent(new Event('billket:admin-signed-out')) }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null
    throw new AdminError(response.status === 404 ? 'This address is not available from here.' : body?.error ?? `Request failed (${response.status})`, response.status)
  }
  return response
}

export type PayState = 'free' | 'paid' | 'expired'
export interface Stats {
  totalSubscribers: number; freeUsers: number; paidActive: number; paidExpired: number; withGstNumber: number; referred: number
  byTier: { tier: string; count: number }[]
  payments: { paid: number; created: number; failed: number; revenueInPaise: number }
  invoiceEmails: Record<string, number>
}
export interface Subscriber {
  businessId: string; businessName: string; ownerName: string | null; phone: string | null; email: string | null; city: string | null; state: string | null
  tier: string; payState: PayState; expiresAt: string | null; gstin: string | null; subscriptionGstin: string | null; referredBy: string | null
  lastPaymentStatus: string | null; lastPaymentAt: string | null; lastPaymentPaise: number | null; invoiceNumber: string | null; invoiceEmail: string | null; createdAt: string
}
export interface SubscriberFilter { q?: string; tier?: string; pay?: PayState | ''; hasGst?: boolean }
export interface InvoiceRow { id: string; number: string; customerName: string; customerEmail: string | null; customerGstin: string | null; planName: string; totalInPaise: number; issuedAt: string; emailStatus: string; emailError: string | null }

export function filterQuery(filter: SubscriberFilter, extra: Record<string, string | number> = {}) {
  const params = new URLSearchParams()
  if (filter.q?.trim()) params.set('q', filter.q.trim())
  if (filter.tier) params.set('tier', filter.tier)
  if (filter.pay) params.set('pay', filter.pay)
  if (filter.hasGst) params.set('hasGst', '1')
  for (const [key, value] of Object.entries(extra)) params.set(key, String(value))
  const text = params.toString()
  return text ? `?${text}` : ''
}

export interface Insights {
  days: number
  kpis: { totalSubscribers: number; paidActive: number; expired: number; free: number; renewalsDue30: number; activeShops7d: number; conversionPct: number
    signups: { value: number; changePct: number }; revenueInPaise: { value: number; changePct: number }; paidOrders: { value: number; changePct: number } }
  series: { date: string; signups: number; revenueInPaise: number }[]
  planMix: { tier: string; count: number }[]
  topStates: { state: string; count: number }[]
}
export interface PaymentRow { id: string; orderId: string; paymentId: string | null; status: string; tier: string; amountInPaise: number; createdAt: string; paidAt: string | null
  businessId: string; businessName: string; phone: string | null; customerGstin: string | null; referredBy: string | null; invoiceId: string | null; invoiceNumber: string | null; invoiceEmail: string | null }
export interface RenewalRow { businessId: string; businessName: string; ownerName: string | null; phone: string | null; email: string | null; tier: string; expiresAt: string; daysLeft: number; overdue: boolean; lastPaidInPaise: number | null }
export interface ReferrerRow { referrer: string; shops: number; paying: number; revenueInPaise: number; brought: { id: string; name: string; tier: string; joinedAt: string; paidInPaise: number }[] }
export interface ShopProfile {
  business: Record<string, any>; owner: { name: string; email: string; role: string; createdAt: string } | null; payState: PayState
  orders: { id: string; orderId: string; paymentId: string | null; status: string; tier: string; amountInPaise: number; createdAt: string; paidAt: string | null; customerGstin: string | null; referredBy: string | null; invoiceId: string | null; invoiceNumber: string | null; invoiceEmail: string | null }[]
  counts: Record<string, number>
  devices: { id: string; deviceName: string | null; platform: string | null; appVersion: string | null; pendingCount: number; failedCount: number; lastError: string | null; lastSeenAt: string; lastSyncAt: string | null }[]
  notes: { id: string; authorName: string; text: string; createdAt: string }[]
  activity: { id: string; action: string; createdAt: string; actor: { name: string; email: string } | null }[]
  lastBillAt: string | null
}
export interface AdminUser { id: string; name: string; email: string; role: string; createdAt: string; businessCount: number; businesses: { id: string; name: string; subscriptionTier: string }[] }
export interface AuditRow { id: string; action: string; entity: string; entityId: string | null; after: string | null; createdAt: string; actor: { name: string; email: string; role: string } | null; business: { id: string; name: string } | null }

const json = async <T>(response: Response): Promise<T> => response.json() as Promise<T>
const download = async (response: Response, name: string) => {
  const url = URL.createObjectURL(await response.blob())
  const link = Object.assign(document.createElement('a'), { href: url, download: `${name}-${new Date().toISOString().slice(0, 10)}.xlsx` })
  document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url)
}

export const adminApi = {
  async login(email: string, password: string) {
    const response = await call('/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    const body = await json<{ token: string; user: { name: string; email: string; role: string } }>(response)
    if (body.user.role !== 'admin' && body.user.role !== 'superadmin') throw new AdminError('This account is not an administrator.', 403)
    setAdminToken(body.token)
    return body.user
  },
  async me() { return json<{ id: string; name: string; email: string; role: string }>(await call('/me')) },
  async dashboard(days: number) { return json<Insights>(await call(`/insights/dashboard?days=${days}`)) },
  async stats() { return json<Stats>(await call('/subscribers/stats')) },
  async subscribers(filter: SubscriberFilter, offset: number, limit = 25) { return json<{ total: number; rows: Subscriber[] }>(await call(`/subscribers${filterQuery(filter, { offset, limit })}`)) },
  async exportSubscribers(filter: SubscriberFilter) { await download(await call(`/subscribers/export.xlsx${filterQuery(filter)}`), 'billket-subscribers') },
  async payments(q: { status?: string; q?: string }, offset: number, limit = 25) {
    const p = new URLSearchParams({ offset: String(offset), limit: String(limit) }); if (q.status) p.set('status', q.status); if (q.q?.trim()) p.set('q', q.q.trim())
    return json<{ total: number; summary: { status: string; count: number; amountInPaise: number }[]; rows: PaymentRow[] }>(await call(`/insights/payments?${p}`))
  },
  async renewals(days: number) { return json<{ days: number; overdue: number; upcoming: number; rows: RenewalRow[] }>(await call(`/insights/renewals?days=${days}`)) },
  async referrals() { return json<{ totalReferred: number; referrers: number; rows: ReferrerRow[] }>(await call('/insights/referrals')) },
  async exportReport(kind: 'payments' | 'renewals' | 'referrals', days = 60) { await download(await call(`/insights/export/${kind}.xlsx?days=${days}`), `billket-${kind}`) },
  async shop(id: string) { return json<ShopProfile>(await call(`/shops/${id}/profile`)) },
  async addNote(id: string, text: string) { return json<{ id: string }>(await call(`/shops/${id}/notes`, { method: 'POST', body: JSON.stringify({ text }) })) },
  async changePlan(id: string, change: { tier?: string; status?: string; expiresAt?: string | null; reason: string }) { return json<unknown>(await call(`/businesses/${id}/subscription`, { method: 'PATCH', body: JSON.stringify(change) })) },
  async invoices() { return json<{ rows: InvoiceRow[] }>(await call('/subscription-invoices')) },
  async resend(id: string) { return (await json<{ outcome: string }>(await call(`/subscription-invoices/${id}/resend`, { method: 'POST' }))).outcome },
  async issueMissing() { return (await json<{ checked: number }>(await call('/subscription-invoices/issue-missing', { method: 'POST' }))).checked },
  async users() { return json<AdminUser[]>(await call('/users')) },
  async setRole(id: string, role: string) { return json<unknown>(await call(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) })) },
  async audit(limit = 100) { return json<AuditRow[]>(await call(`/audit-logs?limit=${limit}`)) },
  async syncQueue(status: string) { return json<{ id: string; entity: string; entityId: string; status: string; attempts?: number; lastError?: string | null; createdAt: string; business: { id: string; name: string } | null }[]>(await call(`/sync/queue?status=${status}`)) },
  async retrySync(id: string) { return json<unknown>(await call(`/sync/retry/${id}`, { method: 'POST' })) },
  async privacy() { return json<{ summary: { completed: number; failed: number; retainedPaymentRecords: number }; requests: { id: string; kind: string; channel: string; status: string; subject: string; businessCount: number; retainedPaymentCount: number; errorCode: string | null; createdAt: string; completedAt: string | null; canRetry: boolean }[] }>(await call('/privacy-requests')) },
  async retryPrivacy(id: string) { return json<unknown>(await call(`/privacy-requests/${id}/retry`, { method: 'POST' })) },
  async health() { return json<{ status: string; uptimeSeconds: number; database: { recordCounts: Record<string, number> }; system: { nodeVersion: string; memory: { rssMb: string; heapUsedMb: string } } }>(await call('/health')) },
  async createBackup() { return json<unknown>(await call('/backups', { method: 'POST' })) },
}
