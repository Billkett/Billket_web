import { createContext, useContext } from 'react'
import type { PayState } from '../../lib/adminApi'

export const money = (paise: number | null | undefined) => paise == null ? '—' : `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const moneyShort = (paise: number) => { const r = paise / 100; return r >= 1e7 ? `₹${(r / 1e7).toFixed(2)} Cr` : r >= 1e5 ? `₹${(r / 1e5).toFixed(2)} L` : r >= 1e3 ? `₹${(r / 1e3).toFixed(1)}k` : `₹${Math.round(r)}` }
export const day = (iso: string | null | undefined) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
export const dayTime = (iso: string | null | undefined) => iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
export const ago = (iso: string | null | undefined, now = Date.now()) => {
  if (!iso) return 'never'
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} d ago`
}
export const PAY_LABEL: Record<PayState, string> = { free: 'Free plan', paid: 'Paid', expired: 'Expired / unpaid' }
export const TIER_LABEL = (tier: string) => tier.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())
export const MAIL_LABEL: Record<string, string> = { sent: 'Emailed', pending: 'Sending', failed: 'Failed', not_configured: 'Email not set up', no_email: 'No email on file' }

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'mute'
export const payTone = (p: PayState): Tone => p === 'paid' ? 'good' : p === 'expired' ? 'bad' : 'info'
export const statusTone = (s: string): Tone => ['paid', 'sent', 'completed', 'synced', 'active'].includes(s) ? 'good' : ['failed', 'expired'].includes(s) ? 'bad' : ['created', 'pending', 'no_email', 'not_configured'].includes(s) ? 'warn' : 'mute'


export type Toast = { id: number; tone: 'good' | 'bad' | 'info'; text: string }
export const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => undefined)
export const useToast = () => useContext(ToastCtx)

export const initials = (name: string) => (name.match(/[A-Za-z0-9]+/g) ?? ['?']).slice(0, 2).map(w => w[0]).join('').toUpperCase()
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
