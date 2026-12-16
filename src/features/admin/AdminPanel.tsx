import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Loader2, LogOut, Mail, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { AdminError, adminApi, adminToken, setAdminToken, type PayState, type Stats, type SubscriberFilter } from '../../lib/adminApi'
import './AdminPanel.css'

const PAGE = 25
const money = (paise: number | null) => paise == null ? '—' : `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const day = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const PAY_LABEL: Record<PayState, string> = { free: 'Free plan', paid: 'Paid', expired: 'Expired / unpaid' }
const MAIL_LABEL: Record<string, string> = { sent: 'Emailed', pending: 'Sending', failed: 'Failed', not_configured: 'Email not set up', no_email: 'No email on file' }

export default function AdminPanel() {
  const [signedIn, setSignedIn] = useState(() => Boolean(adminToken()))
  useEffect(() => {
    document.title = 'Billket'
    const meta = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex,nofollow' })
    document.head.append(meta)
    const out = () => setSignedIn(false)
    window.addEventListener('billket:admin-signed-out', out)
    return () => { meta.remove(); window.removeEventListener('billket:admin-signed-out', out) }
  }, [])
  return signedIn ? <Console onSignOut={() => { setAdminToken(null); setSignedIn(false) }} /> : <Login onDone={() => setSignedIn(true)} />
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('')
    try { await adminApi.login(email.trim(), password); onDone() }
    catch (caught) { setError(caught instanceof AdminError ? caught.message : 'Could not sign in. Check your connection.') }
    finally { setBusy(false) }
  }
  return <main className="adm-login"><form className="adm-card" onSubmit={submit}>
    <span className="adm-badge"><ShieldCheck size={18} /></span><h1>Administrator sign-in</h1><p>Billket staff only.</p>
    <label>Email<input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required /></label>
    <label>Password<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
    {error && <p className="adm-error" role="alert">{error}</p>}
    <button className="primary-button" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : null} Sign in</button>
  </form></main>
}

type Tab = 'overview' | 'subscribers' | 'invoices'

function Console({ onSignOut }: { onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>('overview')
  return <div className="adm-shell">
    <header className="adm-head"><b>Billket <em>Admin</em></b>
      <nav>{(['overview', 'subscribers', 'invoices'] as Tab[]).map(key => <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{key[0].toUpperCase() + key.slice(1)}</button>)}</nav>
      <button className="secondary-button" onClick={onSignOut}><LogOut size={15} /> Sign out</button></header>
    <div className="adm-body">{tab === 'overview' ? <Overview go={setTab} /> : tab === 'subscribers' ? <Subscribers /> : <Invoices />}</div>
  </div>
}

const Kpi = ({ label, value, note, tone = '' }: { label: string; value: string | number; note?: string; tone?: string }) =>
  <div className={`adm-kpi ${tone}`}><span>{label}</span><b className="fit-number">{value}</b>{note && <em>{note}</em>}</div>

function Overview({ go }: { go: (tab: Tab) => void }) {
  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminApi.stats, refetchInterval: 60_000 })
  const s: Stats | undefined = stats.data
  if (stats.isLoading) return <p className="adm-muted"><Loader2 className="spin" size={16} /> Loading…</p>
  if (!s) return <p className="adm-error">{(stats.error as Error)?.message ?? 'Could not load.'} <button className="secondary-button" onClick={() => stats.refetch()}>Try again</button></p>
  const max = Math.max(1, ...s.byTier.map(row => row.count))
  return <>
    <section className="adm-kpis">
      <Kpi label="Total subscribers" value={s.totalSubscribers} note="all businesses" />
      <Kpi label="Free-plan users" value={s.freeUsers} />
      <Kpi label="Paid and active" value={s.paidActive} tone="good" />
      <Kpi label="Expired / unpaid" value={s.paidExpired} tone="warn" note="paid plan that ran out" />
      <Kpi label="With GST number" value={s.withGstNumber} />
      <Kpi label="Came by referral" value={s.referred} />
      <Kpi label="Revenue (paid orders)" value={money(s.payments.revenueInPaise)} tone="good" />
    </section>
    <section className="adm-two">
      <div className="adm-card"><h2>Subscribers by plan</h2>
        {s.byTier.map(row => <div className="adm-bar" key={row.tier}><span>{row.tier}</span><i style={{ width: `${(row.count / max) * 100}%` }} /><b>{row.count}</b></div>)}
        <button className="secondary-button" onClick={() => go('subscribers')}>See the list</button></div>
      <div className="adm-card"><h2>Payments and invoices</h2>
        <dl className="adm-dl"><dt>Paid</dt><dd>{s.payments.paid}</dd><dt>Started, not paid</dt><dd>{s.payments.created}</dd><dt>Failed</dt><dd>{s.payments.failed}</dd>
          {Object.entries(s.invoiceEmails).map(([key, count]) => [<dt key={`${key}k`}>Invoice: {MAIL_LABEL[key] ?? key}</dt>, <dd key={`${key}v`}>{count}</dd>])}</dl>
        <button className="secondary-button" onClick={() => go('invoices')}>See invoices</button></div>
    </section></>
}

function Subscribers() {
  const [filter, setFilter] = useState<SubscriberFilter>({}), [draft, setDraft] = useState(''), [page, setPage] = useState(0), [exporting, setExporting] = useState(false), [error, setError] = useState('')
  const list = useQuery({ queryKey: ['admin', 'subscribers', filter, page], queryFn: () => adminApi.subscribers(filter, page * PAGE, PAGE), placeholderData: keepPreviousData })
  useEffect(() => { const timer = setTimeout(() => { setFilter(current => current.q === draft ? current : { ...current, q: draft }); setPage(0) }, 350); return () => clearTimeout(timer) }, [draft])
  const set = (patch: SubscriberFilter) => { setFilter(current => ({ ...current, ...patch })); setPage(0) }
  const total = list.data?.total ?? 0
  const download = async () => { setExporting(true); setError(''); try { await adminApi.exportXlsx(filter) } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not export.') } finally { setExporting(false) } }
  return <>
    <div className="adm-tools">
      <label className="adm-search"><Search size={15} /><input placeholder="Search name, phone, email, GST, referrer" value={draft} onChange={event => setDraft(event.target.value)} /></label>
      <select value={filter.pay ?? ''} onChange={event => set({ pay: event.target.value as PayState | '' })} aria-label="Payment status"><option value="">All payment states</option><option value="paid">Paid</option><option value="expired">Expired / unpaid</option><option value="free">Free plan</option></select>
      <select value={filter.tier ?? ''} onChange={event => set({ tier: event.target.value })} aria-label="Plan"><option value="">All plans</option>{['free', 'starter', 'silver', 'gold', 'platinum', 'business_pro'].map(tier => <option key={tier} value={tier}>{tier}</option>)}</select>
      <label className="adm-check"><input type="checkbox" checked={Boolean(filter.hasGst)} onChange={event => set({ hasGst: event.target.checked })} /> Has GST number</label>
      <button className="primary-button" onClick={() => void download()} disabled={exporting}>{exporting ? <Loader2 className="spin" size={15} /> : <Download size={15} />} Export to Excel</button>
    </div>
    {error && <p className="adm-error" role="alert">{error}</p>}
    <div className="adm-table"><table><thead><tr><th>Business</th><th>Contact</th><th>Plan</th><th>Payment</th><th>GST number</th><th>Referred by</th><th>Last payment</th><th>Invoice</th></tr></thead>
      <tbody>{list.data?.rows.map(row => <tr key={row.businessId}>
        <td><b>{row.businessName}</b><small>{row.ownerName ?? ''}{row.city ? ` · ${row.city}` : ''}</small></td>
        <td>{row.phone ?? '—'}<small>{row.email ?? ''}</small></td>
        <td className="cap">{row.tier}<small>{row.expiresAt ? `till ${day(row.expiresAt)}` : ''}</small></td>
        <td><span className={`adm-pill ${row.payState}`}>{PAY_LABEL[row.payState]}</span></td>
        <td>{row.subscriptionGstin ?? row.gstin ?? '—'}</td><td>{row.referredBy ?? '—'}</td>
        <td>{money(row.lastPaymentPaise)}<small>{row.lastPaymentStatus ? `${row.lastPaymentStatus} · ${day(row.lastPaymentAt)}` : ''}</small></td>
        <td>{row.invoiceNumber ?? '—'}<small>{row.invoiceEmail ? MAIL_LABEL[row.invoiceEmail] ?? row.invoiceEmail : ''}</small></td></tr>)}
        {list.data && !list.data.rows.length && <tr><td colSpan={8} className="adm-muted">No subscribers match.</td></tr>}</tbody></table></div>
    <div className="adm-pager"><span>{total ? `${page * PAGE + 1}–${Math.min(total, (page + 1) * PAGE)} of ${total}` : ''}</span>
      <button className="secondary-button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <button className="secondary-button" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Next</button></div></>
}

function Invoices() {
  const client = useQueryClient()
  const list = useQuery({ queryKey: ['admin', 'invoices'], queryFn: adminApi.invoices })
  const resend = useMutation({ mutationFn: adminApi.resend, onSettled: () => client.invalidateQueries({ queryKey: ['admin'] }) })
  return <><div className="adm-tools"><button className="secondary-button" onClick={() => list.refetch()}><RefreshCw size={15} /> Refresh</button></div>
    <div className="adm-table"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Plan</th><th>Total</th><th>Issued</th><th>Email</th><th /></tr></thead>
      <tbody>{list.data?.rows.map(row => <tr key={row.id}><td><b>{row.number}</b></td><td>{row.customerName}<small>{row.customerEmail ?? ''}{row.customerGstin ? ` · ${row.customerGstin}` : ''}</small></td>
        <td>{row.planName}</td><td>{money(row.totalInPaise)}</td><td>{day(row.issuedAt)}</td>
        <td><span className={`adm-pill ${row.emailStatus === 'sent' ? 'paid' : row.emailStatus === 'failed' ? 'expired' : 'free'}`}>{MAIL_LABEL[row.emailStatus] ?? row.emailStatus}</span>{row.emailError && <small>{row.emailError}</small>}</td>
        <td><button className="secondary-button" disabled={resend.isPending || !row.customerEmail} onClick={() => resend.mutate(row.id)}><Mail size={14} /> Send again</button></td></tr>)}
        {list.data && !list.data.rows.length && <tr><td colSpan={7} className="adm-muted">No invoices yet. One is made for every paid order.</td></tr>}</tbody></table></div></>
}
