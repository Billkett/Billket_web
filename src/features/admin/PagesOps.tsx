import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Database, RefreshCw } from 'lucide-react'
import { adminApi } from '../../lib/adminApi'
import { Badge, Card, Empty, ErrorBox, PageHead, Segmented, Skeleton, Stat, Table } from './kit'
import { ago, cap, dayTime, statusTone, useToast } from './format'

export function Support({ openShop }: { openShop: (id: string) => void }) {
  const [status, setStatus] = useState('failed'), qc = useQueryClient(), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'sync', status], queryFn: () => adminApi.syncQueue(status) })
  const retry = useMutation({ mutationFn: (id: string) => adminApi.retrySync(id), onSuccess: () => { toast('Queued to retry'); qc.invalidateQueries({ queryKey: ['adm', 'sync'] }) }, onError: e => toast((e as Error).message, 'bad') })
  return <>
    <PageHead title="Support tools" sub="Sync problems on customers' phones" actions={<Segmented value={status} onChange={setStatus} options={[{ value: 'failed', label: 'Failed' }, { value: 'pending', label: 'Waiting' }, { value: 'all', label: 'All' }]} />} />
    <Card pad={false}>{q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={6} /> :
      <Table rows={q.data.slice(0, 100)} rowKey={r => r.id} empty={<Empty title={status === 'failed' ? 'No failed syncs' : 'Nothing here'} hint="Everything is syncing normally." />} cols={[
        { key: 'b', head: 'Shop', render: r => r.business ? <a className="ad-link" onClick={() => openShop(r.business!.id)}>{r.business.name}</a> : '—' },
        { key: 'e', head: 'What', render: r => <>{r.entity}<small>{r.entityId.slice(0, 8)}</small></> }, { key: 's', head: 'Status', render: r => <Badge tone={statusTone(r.status)}>{cap(r.status)}</Badge> },
        { key: 'x', head: 'Error', render: r => <small title={r.lastError ?? ''}>{(r.lastError ?? '').slice(0, 70) || '—'}</small> }, { key: 'c', head: 'When', render: r => ago(r.createdAt) },
        { key: 'r', head: '', render: r => r.status === 'failed' ? <button className="ad-btn" disabled={retry.isPending} onClick={() => retry.mutate(r.id)}><RefreshCw size={14} /> Retry</button> : null }]} />}</Card>
  </>
}

export function Compliance() {
  const qc = useQueryClient(), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'privacy'], queryFn: adminApi.privacy })
  const retry = useMutation({ mutationFn: (id: string) => adminApi.retryPrivacy(id), onSuccess: () => { toast('Deletion finished'); qc.invalidateQueries({ queryKey: ['adm', 'privacy'] }) }, onError: e => toast((e as Error).message, 'bad') })
  return <>
    <PageHead title="Compliance" sub="Privacy and account-deletion requests" />
    {q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={5} /> : <>
      <div className="ad-stats three"><Stat label="Completed" value={q.data.summary.completed} tone="good" /><Stat label="Failed" value={q.data.summary.failed} tone={q.data.summary.failed ? 'bad' : undefined} /><Stat label="Payment records kept" value={q.data.summary.retainedPaymentRecords} note="kept by law" /></div>
      <Card pad={false}><Table rows={q.data.requests} rowKey={r => r.id} empty={<Empty title="No requests yet" />} cols={[
        { key: 'k', head: 'Request', render: r => <>{r.kind}<small>{r.channel}</small></> }, { key: 's', head: 'Status', render: r => <Badge tone={statusTone(r.status)}>{cap(r.status)}</Badge> },
        { key: 'u', head: 'Subject', render: r => <small>{r.subject}</small> }, { key: 'b', head: 'Shops', align: 'right', render: r => r.businessCount },
        { key: 'd', head: 'Created', render: r => dayTime(r.createdAt) }, { key: 'e', head: 'Error', render: r => r.errorCode ?? '—' },
        { key: 'r', head: '', render: r => r.canRetry ? <button className="ad-btn" disabled={retry.isPending} onClick={() => retry.mutate(r.id)}>Finish deletion</button> : null }]} /></Card></>}
  </>
}

const ROLE_NOTE: Record<string, string> = { superadmin: 'Everything', admin: 'Admin panel' }
export function Team({ me }: { me: { id: string; role: string } | undefined }) {
  const qc = useQueryClient(), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'users'], queryFn: adminApi.users })
  const [term, setTerm] = useState('')
  const setRole = useMutation({ mutationFn: (v: { id: string; role: string }) => adminApi.setRole(v.id, v.role), onSuccess: () => { toast('Role updated and logged'); qc.invalidateQueries({ queryKey: ['adm', 'users'] }) }, onError: e => toast((e as Error).message, 'bad') })
  const users = (q.data ?? []).filter(u => !term.trim() || `${u.name} ${u.email}`.toLowerCase().includes(term.trim().toLowerCase()))
  const admins = (q.data ?? []).filter(u => u.role === 'admin' || u.role === 'superadmin')
  return <>
    <PageHead title="Team and roles" sub="Who can open this panel" />
    <Card title={`Administrators (${admins.length})`} pad={false}><Table rows={admins} rowKey={u => u.id} cols={[
      { key: 'n', head: 'Name', render: u => <b>{u.name}</b> }, { key: 'e', head: 'Email', render: u => u.email }, { key: 'r', head: 'Access', render: u => <Badge tone="info">{ROLE_NOTE[u.role]}</Badge> }]} /></Card>
    <Card title="All accounts" action={<input className="ad-inline-search" placeholder="Search…" value={term} onChange={e => setTerm(e.target.value)} />} pad={false}>
      {q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={6} /> :
        <Table rows={users.slice(0, 100)} rowKey={u => u.id} cols={[
          { key: 'n', head: 'Name', render: u => <><b>{u.name}</b><small>{u.email}</small></> }, { key: 'b', head: 'Shops', render: u => u.businesses.map(b => b.name).join(', ') || '—' },
          { key: 'r', head: 'Role', render: u => me?.role === 'superadmin' && u.id !== me.id
            ? <select value={u.role} onChange={e => { if (window.confirm(`Change ${u.name} to ${e.target.value}?`)) setRole.mutate({ id: u.id, role: e.target.value }) }}>{['owner', 'manager', 'salesman', 'cashier', 'accountant', 'ca', 'admin', 'superadmin'].map(r => <option key={r}>{r}</option>)}</select>
            : <Badge tone={u.role === 'owner' ? 'mute' : 'info'}>{u.role}</Badge> }]} />}
    </Card>
    {me?.role !== 'superadmin' && <p className="ad-hint">Only a super administrator can change roles.</p>}
  </>
}

export function AuditLog() {
  const q = useQuery({ queryKey: ['adm', 'audit'], queryFn: () => adminApi.audit(200) })
  const [term, setTerm] = useState('')
  const rows = (q.data ?? []).filter(r => !term.trim() || `${r.action} ${r.actor?.email ?? ''} ${r.business?.name ?? ''} ${r.after ?? ''}`.toLowerCase().includes(term.trim().toLowerCase()))
  return <>
    <PageHead title="Audit log" sub="Who did what, and when. Reading a shop or exporting data is logged too." actions={<input className="ad-inline-search" placeholder="Search action, person, shop…" value={term} onChange={e => setTerm(e.target.value)} />} />
    <Card pad={false}>{q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton rows={8} /> :
      <Table rows={rows} rowKey={r => r.id} empty={<Empty title="No entries" />} cols={[
        { key: 'w', head: 'When', render: r => dayTime(r.createdAt) }, { key: 'a', head: 'Action', render: r => <b>{r.action.replace(/_/g, ' ').toLowerCase()}</b> },
        { key: 'p', head: 'By', render: r => r.actor?.name ?? 'System' }, { key: 's', head: 'Shop', render: r => r.business?.name ?? '—' }, { key: 'x', head: 'Detail', render: r => <small>{r.after?.slice(0, 80) ?? ''}</small> }]} />}</Card>
  </>
}

export function System() {
  const qc = useQueryClient(), toast = useToast()
  const q = useQuery({ queryKey: ['adm', 'health'], queryFn: adminApi.health, refetchInterval: 30_000 })
  const backup = useMutation({ mutationFn: adminApi.createBackup, onSuccess: () => { toast('Backup created'); qc.invalidateQueries({ queryKey: ['adm', 'health'] }) }, onError: e => toast((e as Error).message, 'bad') })
  const h = q.data
  const up = h ? (h.uptimeSeconds >= 86400 ? `${Math.floor(h.uptimeSeconds / 86400)} d` : `${Math.floor(h.uptimeSeconds / 3600)} h`) : '—'
  return <>
    <PageHead title="System health" sub="Refreshes every 30 seconds" actions={<button className="ad-btn" disabled={backup.isPending} onClick={() => backup.mutate()}><Database size={14} /> Back up now</button>} />
    {q.isError ? <ErrorBox error={q.error} retry={() => q.refetch()} /> : !h ? <Skeleton rows={5} /> : <>
      <div className="ad-stats"><Stat label="Server" value={h.status === 'healthy' ? 'Healthy' : h.status} tone={h.status === 'healthy' ? 'good' : 'bad'} /><Stat label="Running for" value={up} />
        <Stat label="Memory" value={`${h.system.memory.rssMb} MB`} note={`heap ${h.system.memory.heapUsedMb} MB`} /><Stat label="Node" value={h.system.nodeVersion} /></div>
      <Card title="Records in the database"><div className="ad-chips">{Object.entries(h.database.recordCounts).map(([k, v]) => <span key={k}><b>{v.toLocaleString('en-IN')}</b>{k.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>)}</div></Card></>}
  </>
}
