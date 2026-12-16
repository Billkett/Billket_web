import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react'
import { ToastCtx, initials, type Tone, type Toast } from './format'

export const Badge = ({ tone = 'mute', children }: { tone?: Tone; children: ReactNode }) => <span className={`ad-badge ${tone}`}>{children}</span>
export const Card = ({ title, action, children, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; pad?: boolean }) =>
  <section className="ad-card">{(title || action) && <header><h2>{title}</h2>{action}</header>}<div className={pad ? 'ad-pad' : ''}>{children}</div></section>

export const PageHead = ({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) =>
  <div className="ad-pagehead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="ad-actions">{actions}</div></div>

export const Stat = ({ label, value, note, tone, change, icon }: { label: string; value: ReactNode; note?: string; tone?: Tone | 'info'; change?: number; icon?: ReactNode }) =>
  <div className={`ad-stat ${tone ?? ''}`}><span className="lbl">{label}{icon && <span className="ico" aria-hidden="true">{icon}</span>}</span><b className="fit-number">{value}</b>
    {change !== undefined ? <em className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change)}% vs previous period</em> : <em>{note ?? ''}</em>}</div>

export const Avatar = ({ name, small }: { name: string; small?: boolean }) => <span className={`ad-avatar ${small ? 'sm' : ''}`} aria-hidden="true">{initials(name)}</span>

export const Empty = ({ title, hint }: { title: string; hint?: string }) => <div className="ad-empty"><b>{title}</b>{hint && <span>{hint}</span>}</div>
export const Busy = ({ label = 'Loading…' }: { label?: string }) => <div className="ad-busy"><Loader2 className="spin" size={16} /> {label}</div>
export const Skeleton = ({ rows = 5 }: { rows?: number }) => <div className="ad-skel">{Array.from({ length: rows }, (_, i) => <i key={i} style={{ width: `${95 - (i * 11) % 40}%` }} />)}</div>
export const ErrorBox = ({ error, retry }: { error: unknown; retry?: () => void }) =>
  <div className="ad-errorbox" role="alert"><AlertCircle size={16} /> {(error as Error)?.message ?? 'Something went wrong.'}{retry && <button className="ad-btn" onClick={retry}>Try again</button>}</div>

export const Pager = ({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) =>
  <div className="ad-pager"><span>{total ? `${page * size + 1}–${Math.min(total, (page + 1) * size)} of ${total}` : '0 results'}</span>
    <button className="ad-btn" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
    <button className="ad-btn" disabled={(page + 1) * size >= total} onClick={() => onPage(page + 1)}>Next</button></div>

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return <div className="ad-seg" role="tablist">{options.map(o => <button key={String(o.value)} role="tab" aria-selected={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
}

export function Drawer({ open, onClose, title, children, width = 560 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [open, onClose])
  if (!open) return null
  return <div className="ad-drawer-wrap" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <aside className="ad-drawer" style={{ width }} role="dialog" aria-modal="true"><header><div>{title}</div><button className="ad-icon" aria-label="Close" onClick={onClose}><X size={18} /></button></header><div className="ad-drawer-body">{children}</div></aside></div>
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  if (!open) return null
  return <div className="ad-modal-wrap" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><div className="ad-modal" role="dialog" aria-modal="true"><h3>{title}</h3><div>{children}</div>{footer && <footer>{footer}</footer>}</div></div>
}

export function ToastHost({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Toast['tone'] = 'good') => {
    const id = Date.now() + Math.random(); setItems(c => [...c, { id, tone, text }]); setTimeout(() => setItems(c => c.filter(t => t.id !== id)), 4200)
  }, [])
  return <ToastCtx.Provider value={push}>{children}<div className="ad-toasts" aria-live="polite">{items.map(t => <div key={t.id} className={`ad-toast ${t.tone}`}>{t.tone === 'good' ? <CheckCircle2 size={16} /> : t.tone === 'bad' ? <AlertCircle size={16} /> : <Info size={16} />} {t.text}</div>)}</div></ToastCtx.Provider>
}

/** Table with sortable headers kept in the parent: pass `sort` and `onSort` for sortable columns. */
export type Col<T> = { key: string; head: string; render: (row: T) => ReactNode; sort?: (a: T, b: T) => number; align?: 'right'; width?: number }
export function Table<T>({ cols, rows, rowKey, onRow, empty }: { cols: Col<T>[]; rows: T[]; rowKey: (r: T) => string; onRow?: (r: T) => void; empty?: ReactNode }) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const active = sort && cols.find(c => c.key === sort.key)?.sort
  const shown = active ? [...rows].sort((a, b) => active(a, b) * sort!.dir) : rows
  return <div className="ad-tablewrap"><table className="ad-table"><thead><tr>{cols.map(c => <th key={c.key} style={{ width: c.width, textAlign: c.align }} className={c.sort ? 'sortable' : ''} onClick={() => c.sort && setSort(s => ({ key: c.key, dir: s?.key === c.key && s.dir === 1 ? -1 : 1 }))} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>{c.head}{sort?.key === c.key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}</th>)}</tr></thead>
    <tbody>{shown.map(r => <tr key={rowKey(r)} className={onRow ? 'click' : ''} onClick={() => onRow?.(r)}>{cols.map(c => <td key={c.key} style={{ textAlign: c.align }}>{c.render(r)}</td>)}</tr>)}
      {!shown.length && <tr><td colSpan={cols.length}>{empty ?? <Empty title="Nothing here yet" />}</td></tr>}</tbody></table></div>
}
