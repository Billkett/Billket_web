import { useId, useState } from 'react'

/** Small SVG charts (no library): they scale to their box and read well in light and dark themes. */
const nice = (max: number) => { if (max <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))); const n = max / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p }

export function AreaChart({ points, format, color = 'var(--ad-brand)', label }: { points: { x: string; y: number }[]; format: (v: number) => string; color?: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640, H = 220, L = 46, R = 12, T = 12, B = 26
  const max = nice(Math.max(1, ...points.map(p => p.y)))
  const x = (i: number) => L + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (W - L - R))
  const y = (v: number) => T + (1 - v / max) * (H - T - B)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ')
  const area = points.length ? `${line} L${x(points.length - 1).toFixed(1)},${H - B} L${x(0).toFixed(1)},${H - B} Z` : ''
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * max)
  const step = Math.max(1, Math.ceil(points.length / 6))
  const gid = `g${useId().replace(/:/g, '')}`
  return <div className="ad-chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onMouseLeave={() => setHover(null)}
    onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(points.length - 1, Math.round(((px - L) / (W - L - R)) * (points.length - 1))))) }}>
    <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".28" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 8} y={y(t) + 4} textAnchor="end" className="axis">{format(t)}</text></g>)}
    {points.map((p, i) => i % step === 0 && <text key={p.x} x={x(i)} y={H - 6} textAnchor="middle" className="axis">{p.x.slice(5)}</text>)}
    {area && <path d={area} fill={`url(#${gid})`} />}{line && <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />}
    {hover !== null && points[hover] && <g><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="cursor" /><circle cx={x(hover)} cy={y(points[hover].y)} r="4.5" fill={color} stroke="var(--ad-surface)" strokeWidth="2" /></g>}
  </svg>{hover !== null && points[hover] && <div className="tip" style={{ left: `${(x(hover) / W) * 100}%` }}><b>{format(points[hover].y)}</b><span>{points[hover].x}</span></div>}</div>
}

export function BarList({ rows, format = String, color = 'var(--ad-brand)' }: { rows: { label: string; value: number; sub?: string }[]; format?: (n: number) => string; color?: string }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  return <div className="ad-barlist">{rows.map(r => <div key={r.label} className="row"><span title={r.label}>{r.label}</span><i><u style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: color }} /></i><b>{format(r.value)}</b></div>)}</div>
}

const PALETTE = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#64748b']
export function Donut({ parts, center }: { parts: { label: string; value: number }[]; center?: { big: string; small: string } }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  const R = 52, C = 2 * Math.PI * R
  const offsets = parts.map((_, i) => parts.slice(0, i).reduce((sum, p) => sum + (p.value / total) * C, 0))
  return <div className="ad-donut"><svg viewBox="0 0 140 140" role="img" aria-label="Share by plan"><circle cx="70" cy="70" r={R} className="ring" />
    {parts.map((p, i) => <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="18" strokeDasharray={`${Math.max(0, (p.value / total) * C - 1.5)} ${C}`} strokeDashoffset={-offsets[i]} transform="rotate(-90 70 70)" />)}
    {center && <g><text x="70" y="68" textAnchor="middle" className="big">{center.big}</text><text x="70" y="86" textAnchor="middle" className="small">{center.small}</text></g>}</svg>
    <ul>{parts.map((p, i) => <li key={p.label}><i style={{ background: PALETTE[i % PALETTE.length] }} />{p.label}<b>{p.value}</b></li>)}</ul></div>
}
