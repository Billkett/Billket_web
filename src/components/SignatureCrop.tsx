import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { cropRect, toSignaturePng, type Box } from '../lib/signature'
import './SignatureCrop.css'

type Props = { source: string; onDone: (png: string) => void; onCancel: () => void }
type Drag = { kind: 'move' | 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; box: Box }

/** Crop box over the picked picture (drag to move, drag a corner to resize), as in the app's signature crop screen. */
export function SignatureCrop({ source, onDone, onCancel }: Props) {
  const img = useRef<HTMLImageElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [box, setBox] = useState<Box>({ x: 0.08, y: 0.2, w: 0.84, h: 0.6 })
  const [clean, setClean] = useState(true)
  const [error, setError] = useState('')
  const drag = useRef<Drag | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const start = (kind: Drag['kind']) => (event: React.PointerEvent) => {
    event.preventDefault(); event.stopPropagation()
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    drag.current = { kind, startX: event.clientX, startY: event.clientY, box }
  }
  const move = (event: React.PointerEvent) => {
    const d = drag.current
    if (!d || !size.w || !size.h) return
    setBox(cropRect(d.box, d.kind, (event.clientX - d.startX) / size.w, (event.clientY - d.startY) / size.h))
  }
  const end = () => { drag.current = null }

  const apply = async () => {
    try { onDone(await toSignaturePng(source, box, clean)) } catch { setError('Could not use this picture. Try another one.') }
  }

  return <div className="sc-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onCancel() }}>
    <section className="sc-modal" role="dialog" aria-modal="true" aria-label="Crop signature">
      <header><div><small>SIGNATURE</small><h2>Crop your signature</h2></div><button type="button" className="icon-button" aria-label="Close" onClick={onCancel}><X size={18}/></button></header>
      <p className="sc-help">Drag the box over your signature. Drag a corner to resize it.</p>
      <div className="sc-stage" onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <img ref={img} src={source} alt="Picture to crop" draggable={false} onLoad={() => { const r = img.current!.getBoundingClientRect(); setSize({ w: r.width, h: r.height }) }} />
        <div className="sc-box" style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }} onPointerDown={start('move')}>
          {(['nw', 'ne', 'sw', 'se'] as const).map(corner => <i key={corner} className={`sc-handle sc-${corner}`} onPointerDown={start(corner)} />)}
        </div>
      </div>
      <label className="sc-check"><input type="checkbox" checked={clean} onChange={event => setClean(event.target.checked)} /> Remove the paper background (keeps only the ink)</label>
      {error && <p className="ni-error" role="alert">{error}</p>}
      <footer><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="button" className="primary-button" onClick={() => void apply()}><Check size={16}/> Use this signature</button></footer>
    </section>
  </div>
}
