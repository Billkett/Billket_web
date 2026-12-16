import { API_BASE_URL } from './api'

/**
 * Admin panel API. The address is not /api/v1/admin: it is /api/v1/<VITE_ADMIN_API_PREFIX>, kept out of
 * the public docs. Hiding it is one layer only; sign-in, the admin role, the IP list and rate limits on the
 * server are what protect it.
 */
export const ADMIN_PANEL_PATH = ((import.meta.env.VITE_ADMIN_PANEL_PATH as string | undefined) || '/biswa/dmr/76299').replace(/\/+$/, '')
const PREFIX = ((import.meta.env.VITE_ADMIN_API_PREFIX as string | undefined) || 'admin').replace(/^\/+|\/+$/g, '')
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

export const adminApi = {
  async login(email: string, password: string) {
    const response = await call('/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    const body = await response.json() as { token: string; user: { email: string; role: string } }
    if (body.user.role !== 'admin' && body.user.role !== 'superadmin') throw new AdminError('This account is not an administrator.', 403)
    setAdminToken(body.token)
    return body.user
  },
  async stats(): Promise<Stats> { return (await call('/subscribers/stats')).json() },
  async subscribers(filter: SubscriberFilter, offset: number, limit = 25): Promise<{ total: number; rows: Subscriber[] }> { return (await call(`/subscribers${filterQuery(filter, { offset, limit })}`)).json() },
  async invoices(): Promise<{ rows: InvoiceRow[] }> { return (await call('/subscription-invoices')).json() },
  async resend(id: string): Promise<string> { return ((await (await call(`/subscription-invoices/${id}/resend`, { method: 'POST' })).json()) as { outcome: string }).outcome },
  async exportXlsx(filter: SubscriberFilter) {
    const blob = await (await call(`/subscribers/export.xlsx${filterQuery(filter)}`)).blob()
    const url = URL.createObjectURL(blob)
    const link = Object.assign(document.createElement('a'), { href: url, download: `billket-subscribers-${new Date().toISOString().slice(0, 10)}.xlsx` })
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url)
  },
}
