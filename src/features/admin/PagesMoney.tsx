import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Mail, RefreshCw, Search } from 'lucide-react'
import { adminApi } from '../../lib/adminApi'
import { BarList } from './charts'
import { Avatar, Badge, Card, Empty, ErrorBox, PageHead, Pager, Segmented, Skeleton, Stat, Table } from './kit'
import { cap, day, MAIL_LABEL, money, moneyShort, statusTone, TIER_LABEL, useToast } from './format'

export function Payments({ openShop }: { openShop: (id: string) => void }) {
  const [status, setStatus] = useState(''), [term, setTerm] = useState(''), [page, setPage] = useState(0)
  const toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'pay', status, term, page], queryFn: () => adminApi.payments({ status, q: term }, page * 25), placeholderData: keepPreviousData })
  const exp = useMutation({ mutationFn: () => adminApi.exportReport('payments'), onSuccess: () => toast('Excel file downloaded'), onError: e => toast((e as Error).message, 'bad') })
  const sum = (s: string) => q.data?.summary.find(x => x.status === s)
  return <>
    <PageHead title="Payments" sub="Every Razorpay order, paid or not" actions={<button className="ad-btn primary" onClick={() => exp.mutate()}><Download size={15} /> Export to Excel</button>} />
    <div className="ad-stats three">
      <Stat label="Paid" value={sum('paid')?.count ?? 0} note={moneyShort(sum('paid')?.amountInPaise ?? 0)} tone="good" />
      <Stat label="Started, not paid" value={sum('created')?.count ?? 0} tone={sum('created')?.count ? 'warn' : undefined} />
      <Stat label="Failed" value={sum('failed')?.count ?? 0} tone={sum('failed')?.count ? 'bad' : undefined} />
    </div>
    <div className="ad-filters">
      <label className="ad-search"><Search size={16} /><input placeholder="Search shop, order, payment id, GST, referrer" value={term} onChange={e => { setTerm(e.target.value); setPage(0) }} /></label>
      <Segmented value={status} onChange={v => { setStatus(v); setPage(0) }} options={[{ value: '', label: 'All' }, { value: 'paid', label: 'Paid' }, { value: 'created', label: 'Not paid' }, { value: 'failed', label: 'Failed' }]} />
    </div>
    <Card pad={false}>{q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={8} /> : <>
      <Table rows={q.data.rows} rowKey={r => r.id} onRow={r => openShop(r.businessId)} empty={<Empty title="No payments yet" />} cols={[
        { key: 'b', head: 'Business', render: r => <div className="ad-who"><Avatar name={r.businessName} /><div><b>{r.businessName}</b><small>{r.phone ?? ''}</small></div></div> },
        { key: 'p', head: 'Plan', render: r => TIER_LABEL(r.tier) },
        { key: 'a', head: 'Amount', align: 'right', render: r => money(r.amountInPaise) },
        { key: 's', head: 'Status', render: r => <Badge tone={statusTone(r.status)}>{r.status === 'created' ? 'Not paid' : cap(r.status)}</Badge> },
        { key: 'd', head: 'Date', render: r => day(r.paidAt ?? r.createdAt) },
        { key: 'o', head: 'Razorpay', render: r => <small>{r.paymentId ?? r.orderId}</small> },
        { key: 'i', head: 'Invoice', render: r => r.invoiceNumber ? <>{r.invoiceNumber}<small>{MAIL_LABEL[r.invoiceEmail ?? ''] ?? ''}</small></> : '—' }]} />
      <Pager page={page} size={25} total={q.data.total} onPage={setPage} /></>}</Card>
  </>
}

export function Renewals({ openShop }: { openShop: (id: string) => void }) {
  const [days, setDays] = useState(30), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'renew', days], queryFn: () => adminApi.renewals(days), placeholderData: keepPreviousData })
  const exp = useMutation({ mutationFn: () => adminApi.exportReport('renewals', days), onSuccess: () => toast('Excel file downloaded'), onError: e => toast((e as Error).message, 'bad') })
  return <>
    <PageHead title="Renewals" sub="Paid plans that end soon, and ones that just ran out, so you can call them" actions={<><Segmented value={days} onChange={setDays} options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 60, label: '60 days' }, { value: 90, label: '90 days' }]} /><button className="ad-btn" onClick={() => exp.mutate()}><Download size={15} /> Excel</button></>} />
    <div className="ad-stats three"><Stat label="Ending soon" value={q.data?.upcoming ?? 0} tone="warn" /><Stat label="Already ended (30d)" value={q.data?.overdue ?? 0} tone={q.data?.overdue ? 'bad' : undefined} /><Stat label="Window" value={`${days} days`} /></div>
    <Card pad={false}>{q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={6} /> :
      <Table rows={q.data.rows} rowKey={r => r.businessId} onRow={r => openShop(r.businessId)} empty={<Empty title="No renewals in this window" hint="Nothing ends soon." />} cols={[
        { key: 'b', head: 'Business', render: r => <div className="ad-who"><Avatar name={r.businessName} /><div><b>{r.businessName}</b><small>{r.ownerName ?? ''}</small></div></div> },
        { key: 'c', head: 'Contact', render: r => <>{r.phone ?? '—'}<small>{r.email ?? ''}</small></> },
        { key: 'p', head: 'Plan', render: r => TIER_LABEL(r.tier) },
        { key: 'e', head: 'Ends', sort: (a, b) => a.daysLeft - b.daysLeft, render: r => <>{day(r.expiresAt)}<small>{r.overdue ? `${-r.daysLeft} d ago` : r.daysLeft === 0 ? 'today' : `in ${r.daysLeft} d`}</small></> },
        { key: 's', head: 'Status', render: r => r.overdue ? <Badge tone="bad">Ended</Badge> : r.daysLeft <= 7 ? <Badge tone="warn">Due this week</Badge> : <Badge tone="info">Upcoming</Badge> },
        { key: 'l', head: 'Last paid', align: 'right', render: r => money(r.lastPaidInPaise) },
        { key: 'm', head: '', render: r => r.email ? <a className="ad-btn" onClick={e => e.stopPropagation()} href={`mailto:${r.email}?subject=${encodeURIComponent('Your Billket plan')}`}><Mail size={14} /> Email</a> : null }]} />}</Card>
  </>
}

export function Referrals({ openShop }: { openShop: (id: string) => void }) {
  const q = useQuery({ queryKey: ['adm', 'refs'], queryFn: adminApi.referrals }), toast = useToast()
  const [open, setOpen] = useState<string | null>(null)
  const exp = useMutation({ mutationFn: () => adminApi.exportReport('referrals'), onSuccess: () => toast('Excel file downloaded'), onError: e => toast((e as Error).message, 'bad') })
  return <>
    <PageHead title="Referrals" sub="Who recommended Billket, and what they brought in" actions={<button className="ad-btn primary" onClick={() => exp.mutate()}><Download size={15} /> Export to Excel</button>} />
    {q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={6} /> : <>
      <div className="ad-stats three"><Stat label="Shops that came by referral" value={q.data.totalReferred} /><Stat label="People who referred" value={q.data.referrers} /><Stat label="Revenue from referrals" value={moneyShort(q.data.rows.reduce((s, r) => s + r.revenueInPaise, 0))} tone="good" /></div>
      <div className="ad-grid2">
        <Card title="Top referrers by revenue">{q.data.rows.length ? <BarList color="var(--ad-good)" format={moneyShort} rows={q.data.rows.slice(0, 8).map(r => ({ label: r.referrer, value: r.revenueInPaise }))} /> : <Empty title="No referrals yet" hint="Shops tell us who recommended Billket when they subscribe." />}</Card>
        <Card title="Everyone who referred" pad={false}><Table rows={q.data.rows} rowKey={r => r.referrer} onRow={r => setOpen(open === r.referrer ? null : r.referrer)} empty={<Empty title="No referrals yet" />} cols={[
          { key: 'r', head: 'Referred by', render: r => <b>{r.referrer}</b> }, { key: 's', head: 'Shops', align: 'right', sort: (a, b) => a.shops - b.shops, render: r => r.shops },
          { key: 'p', head: 'Paying', align: 'right', render: r => r.paying }, { key: 'v', head: 'Revenue', align: 'right', sort: (a, b) => a.revenueInPaise - b.revenueInPaise, render: r => money(r.revenueInPaise) }]} /></Card>
      </div>
      {open && <Card title={`Brought by ${open}`} pad={false}><Table rows={q.data.rows.find(r => r.referrer === open)?.brought ?? []} rowKey={s => s.id} onRow={s => openShop(s.id)} cols={[
        { key: 'n', head: 'Shop', render: s => <b>{s.name}</b> }, { key: 't', head: 'Plan', render: s => TIER_LABEL(s.tier) }, { key: 'j', head: 'Joined', render: s => day(s.joinedAt) }, { key: 'p', head: 'Paid', align: 'right', render: s => money(s.paidInPaise) }]} /></Card>}
    </>}
  </>
}

export function Invoices() {
  const qc = useQueryClient(), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'inv'], queryFn: adminApi.invoices })
  const resend = useMutation({ mutationFn: (id: string) => adminApi.resend(id), onSuccess: o => { toast(`Email: ${MAIL_LABEL[o] ?? o}`, o === 'sent' ? 'good' : 'info'); qc.invalidateQueries({ queryKey: ['adm', 'inv'] }) }, onError: e => toast((e as Error).message, 'bad') })
  const issue = useMutation({ mutationFn: () => adminApi.issueMissing(), onSuccess: n => { toast(`Checked ${n} paid orders`); qc.invalidateQueries({ queryKey: ['adm'] }) }, onError: e => toast((e as Error).message, 'bad') })
  return <>
    <PageHead title="Invoices" sub="Every subscription invoice, numbered per financial year" actions={<button className="ad-btn" disabled={issue.isPending} onClick={() => issue.mutate()}><RefreshCw size={14} /> Create any missing</button>} />
    <Card pad={false}>{q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={6} /> :
      <Table rows={q.data.rows} rowKey={r => r.id} empty={<Empty title="No invoices yet" hint="One is created automatically when a customer pays." />} cols={[
        { key: 'n', head: 'Invoice', render: r => <b>{r.number}</b> }, { key: 'c', head: 'Customer', render: r => <>{r.customerName}<small>{r.customerGstin ?? ''}</small></> },
        { key: 'p', head: 'Plan', render: r => r.planName }, { key: 'a', head: 'Total', align: 'right', render: r => money(r.totalInPaise) }, { key: 'd', head: 'Issued', render: r => day(r.issuedAt) },
        { key: 'e', head: 'Email', render: r => <><Badge tone={statusTone(r.emailStatus)}>{MAIL_LABEL[r.emailStatus] ?? r.emailStatus}</Badge>{r.emailError && <small title={r.emailError}>{r.emailError.slice(0, 40)}</small>}</> },
        { key: 'r', head: '', render: r => <button className="ad-btn" disabled={resend.isPending} onClick={() => resend.mutate(r.id)}><Mail size={14} /> Send again</button> }]} />}</Card>
  </>
}
