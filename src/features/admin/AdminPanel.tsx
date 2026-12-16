import { useEffect, useRef, useState } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Activity, BellRing, ChevronRight, CreditCard, FileText, Gift, LayoutDashboard, Loader2, LogOut, Menu, Moon, Search, Sun, Users, UsersRound, Wrench, ScrollText, Scale } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ADMIN_PANEL_PATH, AdminError, adminApi, adminToken, setAdminToken } from '../../lib/adminApi'
import { Customers, Dashboard, ShopDrawer } from './PagesCustomers'
import { Invoices, Payments, Referrals, Renewals } from './PagesMoney'
import { AuditLog, Compliance, Support, System, Team } from './PagesOps'
import { Avatar, ToastHost } from './kit'
import { TIER_LABEL } from './format'
import './AdminPanel.css'

const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15_000, refetchOnWindowFocus: false } } })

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
  const theme = useTheme()
  return <QueryClientProvider client={client}><ToastHost><div className="ad-root" data-theme={theme.mode}>
    {signedIn ? <Console theme={theme} onSignOut={() => { setAdminToken(null); client.clear(); setSignedIn(false) }} /> : <Login onDone={() => setSignedIn(true)} />}
  </div></ToastHost></QueryClientProvider>
}

function useTheme() {
  const [mode, setMode] = useState<'light' | 'dark'>(() => (localStorage.getItem('billket.admin.theme') as 'light' | 'dark' | null) ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const toggle = () => setMode(m => { const next = m === 'light' ? 'dark' : 'light'; localStorage.setItem('billket.admin.theme', next); return next })
  return { mode, toggle }
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('')
    try { await adminApi.login(email.trim(), password); onDone() }
    catch (caught) { setError(caught instanceof AdminError ? caught.message : 'Could not sign in. Check your connection.') }
    finally { setBusy(false) }
  }
  return <main className="ad-login"><form className="ad-card ad-loginbox" onSubmit={submit}>
    <img src="/billket-logo.png" alt="" /><div><h1>Billket Admin</h1><p>Sign in with your administrator account.</p></div>
    <label className="ad-field">Email<input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required autoFocus /></label>
    <label className="ad-field">Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
    {error && <p className="ad-error" role="alert">{error}</p>}
    <button className="ad-btn primary wide" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : null} Sign in</button>
  </form></main>
}

const NAV: { group: string; items: { id: string; label: string; icon: typeof Users }[] }[] = [
  { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  { group: 'Customers', items: [{ id: 'customers', label: 'Customers', icon: Users }, { id: 'renewals', label: 'Renewals', icon: BellRing }, { id: 'referrals', label: 'Referrals', icon: Gift }] },
  { group: 'Money', items: [{ id: 'payments', label: 'Payments', icon: CreditCard }, { id: 'invoices', label: 'Invoices', icon: FileText }] },
  { group: 'Operations', items: [{ id: 'support', label: 'Support tools', icon: Wrench }, { id: 'compliance', label: 'Compliance', icon: Scale }, { id: 'system', label: 'System health', icon: Activity }] },
  { group: 'Admin', items: [{ id: 'team', label: 'Team and roles', icon: UsersRound }, { id: 'audit', label: 'Audit log', icon: ScrollText }] },
]
const ALL = NAV.flatMap(g => g.items)

function Console({ onSignOut, theme }: { onSignOut: () => void; theme: { mode: string; toggle: () => void } }) {
  const where = useLocation(), navigate = useNavigate()
  const page = where.pathname.slice(ADMIN_PANEL_PATH.length).split('/').filter(Boolean)[0] ?? 'dashboard'
  const [menu, setMenu] = useState(false), [shop, setShop] = useState<string | null>(null), [find, setFind] = useState(false)
  const me = useQuery({ queryKey: ['adm', 'me'], queryFn: adminApi.me })
  const health = useQuery({ queryKey: ['adm', 'live'], queryFn: adminApi.health, refetchInterval: 60_000 })
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  const current = ALL.find(i => i.id === page) ?? ALL[0]
  const go = (id: string) => { navigate(`${ADMIN_PANEL_PATH}/${id}`); setMenu(false); window.scrollTo({ top: 0 }) }
  // /biswa/dmr/76299 and unknown pages settle on a real page address.
  useEffect(() => { if (page !== current.id || !where.pathname.slice(ADMIN_PANEL_PATH.length).replace(/\//g, '')) navigate(`${ADMIN_PANEL_PATH}/${current.id}`, { replace: true }) }, [page, current.id, where.pathname, navigate])
  const live = health.isError ? 'off' : health.data?.status === 'healthy' ? 'on' : 'wait'
  return <div className="ad-shell">
    <aside className={`ad-side ${menu ? 'open' : ''}`} aria-label="Admin menu">
      <div className="ad-brand"><img src="/billket-logo.png" alt="" /><div><b>Billket</b><small>Admin console</small></div></div>
      <nav>{NAV.map(g => <div key={g.group}><h4>{g.group}</h4>{g.items.map(i => <button key={i.id} className={i.id === current.id ? 'on' : ''} aria-current={i.id === current.id ? 'page' : undefined} onClick={() => go(i.id)}><i.icon size={18} />{i.label}</button>)}</div>)}</nav>
      <div className="ad-sidecard"><small>Every action here is logged</small><b>Audit trail on</b><button onClick={() => go('audit')}>View audit log</button></div>
      <div className="ad-user"><Avatar name={me.data?.name ?? 'A'} /><div><b>{me.data?.name ?? '…'}</b><small>{me.data?.role === 'superadmin' ? 'Super administrator' : 'Administrator'}</small></div>
        <button className="ad-icon" aria-label="Sign out" title="Sign out" onClick={onSignOut}><LogOut size={17} /></button></div>
    </aside>
    {menu && <div className="ad-scrim" onClick={() => setMenu(false)} />}
    <div className="ad-main">
      <header className="ad-top"><button className="ad-icon menu" aria-label="Open menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
        <div className="ad-crumb"><span>Admin</span><ChevronRight size={14} /><b>{current.label}</b></div>
        {live !== 'wait' && <span className={`ad-live ${live === 'off' ? 'off' : ''}`} title={live === 'off' ? 'The server did not answer' : 'The server is healthy'}><i />{live === 'off' ? 'Offline' : 'Live'}</span>}
        <button className="ad-icon" aria-label="Switch theme" onClick={theme.toggle}>{theme.mode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        <button className="ad-find" aria-label="Jump to a shop or page" onClick={() => setFind(true)}><Search size={16} /><span>Jump to…</span><kbd>Ctrl K</kbd></button></header>
      <main className="ad-content" key={current.id}>
        {current.id === 'dashboard' && <Dashboard go={go} />}
        {current.id === 'customers' && <Customers openShop={setShop} />}
        {current.id === 'renewals' && <Renewals openShop={setShop} />}
        {current.id === 'referrals' && <Referrals openShop={setShop} />}
        {current.id === 'payments' && <Payments openShop={setShop} />}
        {current.id === 'invoices' && <Invoices />}
        {current.id === 'support' && <Support openShop={setShop} />}
        {current.id === 'compliance' && <Compliance />}
        {current.id === 'system' && <System />}
        {current.id === 'team' && <Team me={me.data} />}
        {current.id === 'audit' && <AuditLog />}
      </main>
    </div>
    <ShopDrawer id={shop} onClose={() => setShop(null)} />
    {find && <Finder onClose={() => setFind(false)} onShop={id => { setFind(false); setShop(id) }} onPage={id => { setFind(false); go(id) }} />}
  </div>
}

/** Ctrl K: jump to a page or find a shop by name, phone, email, GST or referrer. */
function Finder({ onClose, onShop, onPage }: { onClose: () => void; onShop: (id: string) => void; onPage: (id: string) => void }) {
  const [term, setTerm] = useState(''), [debounced, setDebounced] = useState(''), [sel, setSel] = useState(0), input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => { const t = setTimeout(() => setDebounced(term.trim()), 220); return () => clearTimeout(t) }, [term])
  const shops = useQuery({ queryKey: ['adm', 'find', debounced], queryFn: () => adminApi.subscribers({ q: debounced }, 0, 6), enabled: debounced.length >= 2 })
  const pages = ALL.filter(p => !term.trim() || p.label.toLowerCase().includes(term.trim().toLowerCase())).slice(0, 5)
  const items = [...(shops.data?.rows ?? []).map(r => ({ key: r.businessId, label: r.businessName, sub: `${r.phone ?? ''} ${TIER_LABEL(r.tier)}`, run: () => onShop(r.businessId) })), ...pages.map(p => ({ key: p.id, label: p.label, sub: 'Go to page', run: () => onPage(p.id) }))]
  return <div className="ad-modal-wrap top" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><div className="ad-palette" role="dialog" aria-label="Search">
    <label><Search size={17} /><input ref={input} value={term} placeholder="Search a shop, phone, GST number, or a page" onChange={e => { setTerm(e.target.value); setSel(0) }}
      onKeyDown={e => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(items.length - 1, s + 1)) } else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)) } else if (e.key === 'Enter') items[sel]?.run() }} /></label>
    <ul>{items.map((it, i) => <li key={it.key} className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={it.run}><b>{it.label}</b><small>{it.sub}</small></li>)}
      {!items.length && <li className="none">{shops.isFetching ? 'Searching…' : 'No match'}</li>}</ul></div></div>
}
