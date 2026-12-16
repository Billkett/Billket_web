import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowRight, BadgeCheck, CalendarClock, Download, Search, Store, TrendingDown, TrendingUp } from 'lucide-react'
import { adminApi, type Insights, type PayState, type SubscriberFilter } from '../../lib/adminApi'
import { AreaChart, BarList, Donut } from './charts'
import { Avatar, Badge, Card, Drawer, Empty, ErrorBox, Modal, PageHead, Pager, Segmented, Skeleton, Stat, Table } from './kit'
import { ago, cap, day, dayTime, money, moneyShort, PAY_LABEL, payTone, statusTone, TIER_LABEL, useToast } from './format'

const RANGES = [{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 365, label: '1 year' }]

const Delta = ({ pct }: { pct: number }) => <span className={`ad-pill ${pct > 0 ? '' : pct < 0 ? 'down' : 'flat'}`}>{pct > 0 ? <TrendingUp size={13} /> : pct < 0 ? <TrendingDown size={13} /> : null}{pct > 0 ? '+' : ''}{pct}%</span>

export function Dashboard({ go }: { go: (page: string) => void }) {
  const [days, setDays] = useState(30)
  const q = useQuery({ queryKey: ['adm', 'dash', days], queryFn: () => adminApi.dashboard(days), placeholderData: keepPreviousData })
  if (q.isError) return <ErrorBox error={q.error} retry={() => q.refetch()} />
  const d: Insights | undefined = q.data
  const range = RANGES.find(r => r.value === days)?.label ?? ''
  return <>
    <PageHead title="Dashboard" sub="How Billket is doing across all shops" actions={<Segmented value={days} options={RANGES} onChange={setDays} />} />
    {!d ? <Skeleton rows={6} /> : <>
      <div className="ad-dash-top">
        <section className="ad-hero" aria-label="Snapshot">
          <div><h2>Last {range} at a glance</h2><p>Compared with the {range} before</p></div>
          <div className="ad-hero-grid">
            <div><span>Revenue</span><b className="fit-number">{moneyShort(d.kpis.revenueInPaise.value)}</b><Delta pct={d.kpis.revenueInPaise.changePct} /></div>
            <div><span>New sign-ups</span><b className="fit-number">{d.kpis.signups.value}</b><Delta pct={d.kpis.signups.changePct} /></div>
            <div><span>Paid orders</span><b className="fit-number">{d.kpis.paidOrders.value}</b><Delta pct={d.kpis.paidOrders.changePct} /></div>
          </div>
          <footer><span>{d.kpis.totalSubscribers} shops in total, {d.kpis.conversionPct}% have paid</span><button onClick={() => go('payments')}>Open payments <ArrowRight size={15} /></button></footer>
        </section>
        <Card title="Subscribers by plan" action={<button className="ad-link" onClick={() => go('customers')}>See customers</button>}>
          <Donut parts={d.planMix.map(p => ({ label: TIER_LABEL(p.tier), value: p.count }))} center={{ big: String(d.kpis.totalSubscribers), small: 'shops' }} /></Card>
      </div>
      <div className="ad-stats four">
        <Stat label="Paying now" value={d.kpis.paidActive} note="plan is active" tone="good" icon={<BadgeCheck size={17} />} />
        <Stat label="Expired / unpaid" value={d.kpis.expired} note="paid plan that ran out" tone={d.kpis.expired ? 'bad' : undefined} icon={<AlertTriangle size={17} />} />
        <Stat label="Renewals due" value={d.kpis.renewalsDue30} note="ending in the next 30 days" tone={d.kpis.renewalsDue30 ? 'warn' : undefined} icon={<CalendarClock size={17} />} />
        <Stat label="Active shops" value={d.kpis.activeShops7d} note="synced in the last 7 days" tone="info" icon={<Store size={17} />} />
      </div>
      <div className="ad-grid2">
        <Card title="Revenue"><AreaChart label="Revenue over time" points={d.series.map(p => ({ x: p.date, y: p.revenueInPaise }))} format={moneyShort} color="var(--ad-good)" /></Card>
        <Card title="New sign-ups"><AreaChart label="Sign-ups over time" points={d.series.map(p => ({ x: p.date, y: p.signups }))} format={n => String(Math.round(n))} /></Card>
      </div>
      <Card title="Where shops are">{d.topStates.length ? <BarList rows={d.topStates.map(s => ({ label: s.state, value: s.count }))} /> : <Empty title="No state saved yet" hint="Shops add their state in Business details." />}</Card>
    </>}
  </>
}

const PAY_OPTIONS: { value: PayState | ''; label: string }[] = [{ value: '', label: 'All payment states' }, { value: 'paid', label: 'Paid' }, { value: 'expired', label: 'Expired / unpaid' }, { value: 'free', label: 'Free plan' }]
const PLANS = ['free', 'starter', 'silver', 'gold', 'business_pro']

export function Customers({ openShop }: { openShop: (id: string) => void }) {
  const [filter, setFilter] = useState<SubscriberFilter>({ q: '', tier: '', pay: '', hasGst: false })
  const [term, setTerm] = useState(''), [page, setPage] = useState(0)
  const toast = useToast()
  const applied = { ...filter, q: term }
  const q = useQuery({ queryKey: ['adm', 'customers', applied, page], queryFn: () => adminApi.subscribers(applied, page * 25), placeholderData: keepPreviousData })
  const exportXlsx = useMutation({ mutationFn: () => adminApi.exportSubscribers(applied), onSuccess: () => toast('Excel file downloaded'), onError: e => toast((e as Error).message, 'bad') })
  const set = (patch: Partial<SubscriberFilter>) => { setFilter(f => ({ ...f, ...patch })); setPage(0) }
  return <>
    <PageHead title="Customers" sub="Every shop on Billket. Click a row to see everything about it."
      actions={<button className="ad-btn primary" disabled={exportXlsx.isPending} onClick={() => exportXlsx.mutate()}><Download size={15} /> Export to Excel</button>} />
    <div className="ad-filters">
      <label className="ad-search"><Search size={16} /><input placeholder="Search name, phone, email, GST, referrer" value={term} onChange={e => { setTerm(e.target.value); setPage(0) }} /></label>
      <select value={filter.pay ?? ''} onChange={e => set({ pay: e.target.value as PayState | '' })}>{PAY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      <select value={filter.tier ?? ''} onChange={e => set({ tier: e.target.value })}><option value="">All plans</option>{PLANS.map(p => <option key={p} value={p}>{TIER_LABEL(p)}</option>)}</select>
      <label className="ad-check"><input type="checkbox" checked={Boolean(filter.hasGst)} onChange={e => set({ hasGst: e.target.checked })} /> Has GST number</label>
    </div>
    <Card pad={false}>
      {q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={8} /> : <>
        <Table rows={q.data.rows} rowKey={r => r.businessId} onRow={r => openShop(r.businessId)} empty={<Empty title="No customers match" hint="Try clearing a filter." />} cols={[
          { key: 'n', head: 'Business', sort: (a, b) => a.businessName.localeCompare(b.businessName), render: r => <div className="ad-who"><Avatar name={r.businessName} /><div><b>{r.businessName}</b><small>{[r.ownerName, r.city].filter(Boolean).join(' · ')}</small></div></div> },
          { key: 'c', head: 'Contact', render: r => <>{r.phone ?? '—'}<small>{r.email ?? ''}</small></> },
          { key: 'p', head: 'Plan', render: r => <>{TIER_LABEL(r.tier)}<small>{r.expiresAt ? `Till ${day(r.expiresAt)}` : ''}</small></> },
          { key: 's', head: 'Payment', render: r => <><Badge tone={payTone(r.payState)}>{PAY_LABEL[r.payState]}</Badge>{r.lastPaymentPaise != null && <small>Last {money(r.lastPaymentPaise)} · {day(r.lastPaymentAt)}</small>}</> },
          { key: 'g', head: 'GST number', render: r => r.subscriptionGstin ?? r.gstin ?? '—' },
          { key: 'r', head: 'Referred by', render: r => r.referredBy ?? '—' },
        ]} />
        <Pager page={page} size={25} total={q.data.total} onPage={setPage} />
      </>}
    </Card>
  </>
}

export function ShopDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient(), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'shop', id], queryFn: () => adminApi.shop(id!), enabled: Boolean(id) })
  const [note, setNote] = useState(''), [plan, setPlan] = useState(false)
  const addNote = useMutation({ mutationFn: () => adminApi.addNote(id!, note), onSuccess: () => { setNote(''); toast('Note saved'); qc.invalidateQueries({ queryKey: ['adm', 'shop', id] }) }, onError: e => toast((e as Error).message, 'bad') })
  const p = q.data, b = p?.business
  return <Drawer open={Boolean(id)} onClose={onClose} width={640} title={p ? <><h2>{b!.name}</h2><span className="ad-sub">{[b!.ownerName, b!.city, b!.state].filter(Boolean).join(' · ')}</span></> : 'Shop'}>
    {q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !p ? <Skeleton rows={9} /> : <>
      <div className="ad-kv">
        <div><span>Plan</span><b>{TIER_LABEL(b!.subscriptionTier)}</b></div>
        <div><span>Payment</span><Badge tone={payTone(p.payState)}>{PAY_LABEL[p.payState]}</Badge></div>
        <div><span>Plan ends</span><b>{day(b!.subscriptionExpiresAt)}</b></div>
        <div><span>Joined</span><b>{day(b!.createdAt)}</b></div>
        <div><span>Phone</span><b>{b!.phone ?? '—'}</b></div>
        <div><span>Email</span><b>{[b!.email, p.owner?.email].find(e => e && !/@phone\.billapp\.in$/i.test(e)) ?? '—'}</b></div>
        <div><span>GST number</span><b>{b!.gstin ?? '—'}</b></div>
        <div><span>Referred by</span><b>{b!.referredBy ?? '—'}</b></div>
        <div><span>Last bill</span><b>{p.lastBillAt ? ago(p.lastBillAt) : 'none yet'}</b></div>
        <div><span>Devices allowed</span><b>{b!.maxDevices ?? '—'}</b></div>
      </div>
      <div className="ad-actions"><button className="ad-btn primary" onClick={() => setPlan(true)}>Change plan</button></div>
      <h3 className="ad-h3">Usage</h3>
      <div className="ad-chips">{Object.entries({ Bills: p.counts.invoices, Customers: p.counts.customers, Items: p.counts.products, Suppliers: p.counts.suppliers, Payments: p.counts.payments, Expenses: p.counts.expenses, Staff: p.counts.staff }).map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}</div>
      <h3 className="ad-h3">Payments</h3>
      {p.orders.length ? <Table rows={p.orders} rowKey={r => r.id} cols={[
        { key: 'd', head: 'Date', render: r => day(r.paidAt ?? r.createdAt) }, { key: 't', head: 'Plan', render: r => TIER_LABEL(r.tier) },
        { key: 'a', head: 'Amount', align: 'right', render: r => money(r.amountInPaise) }, { key: 's', head: 'Status', render: r => <Badge tone={statusTone(r.status)}>{r.status === 'created' ? 'Not paid' : cap(r.status)}</Badge> },
        { key: 'i', head: 'Invoice', render: r => r.invoiceNumber ?? '—' }]} /> : <Empty title="No payments" />}
      <h3 className="ad-h3">Devices</h3>
      {p.devices.length ? <Table rows={p.devices} rowKey={r => r.id} cols={[
        { key: 'n', head: 'Device', render: r => <>{r.deviceName ?? 'Device'}<small>{[r.platform, r.appVersion && `v${r.appVersion}`].filter(Boolean).join(' · ')}</small></> },
        { key: 'l', head: 'Last seen', render: r => ago(r.lastSeenAt) }, { key: 'p', head: 'Waiting', align: 'right', render: r => r.pendingCount },
        { key: 'f', head: 'Failed', align: 'right', render: r => r.failedCount ? <Badge tone="bad">{r.failedCount}</Badge> : 0 }]} /> : <Empty title="No device has synced yet" />}
      {p.counts.failedSync > 0 && <p className="ad-warn">{p.counts.failedSync} sync items failed for this shop. See Support tools.</p>}
      <h3 className="ad-h3">Team notes</h3>
      <div className="ad-noteform"><textarea rows={3} maxLength={2000} placeholder="Called today, wants to move to Gold next month…" value={note} onChange={e => setNote(e.target.value)} />
        <button className="ad-btn primary" disabled={!note.trim() || addNote.isPending} onClick={() => addNote.mutate()}>Save note</button></div>
      {p.notes.map(n => <div key={n.id} className="ad-note"><p>{n.text}</p><small>{n.authorName} · {dayTime(n.createdAt)}</small></div>)}
      <h3 className="ad-h3">Recent activity</h3>
      {p.activity.length ? <ul className="ad-timeline">{p.activity.map(a => <li key={a.id}><b>{a.action.replace(/_/g, ' ').toLowerCase()}</b><small>{a.actor?.name ?? 'System'} · {dayTime(a.createdAt)}</small></li>)}</ul> : <Empty title="Nothing logged" />}
      <PlanModal open={plan} onClose={() => setPlan(false)} id={id!} current={b!.subscriptionTier} />
    </>}
  </Drawer>
}

function PlanModal({ open, onClose, id, current }: { open: boolean; onClose: () => void; id: string; current: string }) {
  const qc = useQueryClient(), toast = useToast()
  const [tier, setTier] = useState(current), [days, setDays] = useState(30), [reason, setReason] = useState('')
  const save = useMutation({
    mutationFn: () => adminApi.changePlan(id, { tier, status: 'active', expiresAt: tier === 'free' ? null : new Date(Date.now() + days * 86_400_000).toISOString(), reason }),
    onSuccess: () => { toast('Plan updated and logged'); qc.invalidateQueries({ queryKey: ['adm'] }); setReason(''); onClose() }, onError: e => toast((e as Error).message, 'bad'),
  })
  return <Modal open={open} onClose={onClose} title="Change plan" footer={<><button className="ad-btn" onClick={onClose}>Cancel</button><button className="ad-btn primary" disabled={reason.trim().length < 3 || save.isPending} onClick={() => save.mutate()}>Apply change</button></>}>
    <label className="ad-field">Plan<select value={tier} onChange={e => setTier(e.target.value)}>{PLANS.map(p => <option key={p} value={p}>{TIER_LABEL(p)}</option>)}</select></label>
    {tier !== 'free' && <label className="ad-field">Active for (days from today)<input type="number" min={1} max={3650} value={days} onChange={e => setDays(Math.max(1, Number(e.target.value) || 1))} /></label>}
    <label className="ad-field">Reason (kept in the audit log)<input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Paid by bank transfer, ref 123" maxLength={300} /></label>
  </Modal>
}
