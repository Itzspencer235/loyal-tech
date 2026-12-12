import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { imgUrl } from '../lib/format'
import { useT } from '../lib/i18n'

const MIN = 1
const MAX = 5
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

// Full-screen photo viewer.
// Zoom is fully in the user's hands: pinch with two fingers, mouse wheel / trackpad,
// or the − / + buttons, to any level from 100% to 500%. Drag to move around while zoomed.
// Double-tap is a shortcut (zoom to that spot / back to fit). Swipe to change photo when not zoomed.
export default function Lightbox({ images, start, alt, onClose }: { images: string[]; start: number; alt: string; onClose: (i: number) => void }) {
  const tr = useT()
  const n = images.length
  const [i, setI] = useState(start)
  const [v, setV] = useState({ s: 1, x: 0, y: 0 })
  const [moving, setMoving] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const view = useRef(v)
  view.current = v

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ startX: number; startY: number; vx: number; vy: number; dist: number; s: number; midX: number; midY: number; moved: boolean } | null>(null)
  const lastTap = useRef(0)

  // Keep the photo from being dragged completely off screen.
  const fit = useCallback((s: number, x: number, y: number) => {
    const r = stage.current?.getBoundingClientRect()
    if (!r) return { s, x, y }
    const mx = ((s - 1) * r.width) / 2, my = ((s - 1) * r.height) / 2
    return { s, x: clamp(x, -mx, mx), y: clamp(y, -my, my) }
  }, [])

  // Zoom to scale `s`, keeping the point (cx, cy) on screen where it is.
  const zoomTo = useCallback((s: number, cx?: number, cy?: number) => {
    const r = stage.current?.getBoundingClientRect()
    const cur = view.current
    s = clamp(s, MIN, MAX)
    if (!r || s === MIN) { setV({ s: MIN, x: 0, y: 0 }); return }
    const px = (cx ?? r.left + r.width / 2) - (r.left + r.width / 2)
    const py = (cy ?? r.top + r.height / 2) - (r.top + r.height / 2)
    const k = s / cur.s
    setV(fit(s, px - (px - cur.x) * k, py - (py - cur.y) * k))
  }, [fit])

  const go = (d: number) => { setV({ s: 1, x: 0, y: 0 }); setI((k) => (k + d + n) % n) }

  useEffect(() => {
    const html = document.documentElement
    html.classList.add('lock-scroll')
    return () => html.classList.remove('lock-scroll')
  }, [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(i)
      else if (e.key === '+' || e.key === '=') zoomTo(view.current.s + 0.5)
      else if (e.key === '-') zoomTo(view.current.s - 0.5)
      else if (e.key === '0') zoomTo(1)
      else if (view.current.s === 1 && n > 1 && e.key === 'ArrowRight') go(1)
      else if (view.current.s === 1 && n > 1 && e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  // Mouse wheel / trackpad pinch: smooth zoom towards the cursor.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomTo(view.current.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [zoomTo])

  const startGesture = () => {
    const pts = [...pointers.current.values()]
    const cur = view.current
    const [a, b] = pts
    gesture.current = {
      startX: a.x, startY: a.y, vx: cur.x, vy: cur.y, s: cur.s, moved: false,
      dist: b ? Math.hypot(b.x - a.x, b.y - a.y) : 0,
      midX: b ? (a.x + b.x) / 2 : a.x, midY: b ? (a.y + b.y) / 2 : a.y,
    }
  }

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    try { stage.current?.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setMoving(true)
    startGesture()
  }

  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (!g) return
    const pts = [...pointers.current.values()]
    if (pts.length >= 2) {
      // Pinch: zoom by finger distance around the midpoint, and follow the midpoint.
      const [a, b] = pts
      const dist = Math.hypot(b.x - a.x, b.y - a.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const s = clamp((g.s * dist) / (g.dist || dist), MIN, MAX)
      const r = stage.current!.getBoundingClientRect()
      const px = g.midX - (r.left + r.width / 2), py = g.midY - (r.top + r.height / 2)
      const k = s / g.s
      g.moved = true
      setV(s === MIN ? { s: 1, x: 0, y: 0 } : fit(s, px - (px - g.vx) * k + (mid.x - g.midX), py - (py - g.vy) * k + (mid.y - g.midY)))
    } else if (view.current.s > 1) {
      // One finger while zoomed: move around the photo.
      const dx = e.clientX - g.startX, dy = e.clientY - g.startY
      if (Math.abs(dx) + Math.abs(dy) > 4) g.moved = true
      setV(fit(view.current.s, g.vx + dx, g.vy + dy))
    } else if (Math.abs(e.clientX - g.startX) + Math.abs(e.clientY - g.startY) > 6) {
      g.moved = true
    }
  }

  const onUp = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return
    const g = gesture.current
    const wasPinch = pointers.current.size >= 2
    pointers.current.delete(e.pointerId)
    if (pointers.current.size > 0) { startGesture(); return } // one finger lifted from a pinch: keep going
    setMoving(false)
    gesture.current = null
    if (!g || wasPinch) return
    const dx = e.clientX - g.startX, dy = e.clientY - g.startY
    if (view.current.s === 1 && g.moved) {
      if (n > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1)
      else if (dy > 100 && Math.abs(dy) > Math.abs(dx)) onClose(i)
      return
    }
    if (!g.moved) {
      const now = Date.now()
      if (now - lastTap.current < 300) { lastTap.current = 0; zoomTo(view.current.s > 1 ? 1 : 2.5, e.clientX, e.clientY) }
      else lastTap.current = now
    }
  }

  const pct = Math.round(v.s * 100)
  const btn = 'grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30'

  return (
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[80] flex select-none flex-col bg-neutral-950 text-white" style={{ height: '100dvh' }}>
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="w-12 text-sm font-medium text-white/70">{n > 1 ? `${i + 1} / ${n}` : ''}</span>
        <button onClick={() => onClose(i)} aria-label={tr('Close')} className={btn}><X className="h-6 w-6" /></button>
      </div>

      <div
        ref={stage}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{ touchAction: 'none', cursor: v.s > 1 ? (moving ? 'grabbing' : 'grab') : 'default' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <img
          key={images[i]}
          src={imgUrl(images[i], 2000)}
          alt={alt}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain p-2 sm:p-6"
          style={{ transform: `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.s})`, transition: moving ? 'none' : 'transform 0.2s ease-out', willChange: 'transform' }}
        />
        {n > 1 && v.s === 1 && (
          <>
            <button onClick={() => go(-1)} aria-label={tr('Previous photo')} className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 ring-1 ring-white/20 hover:bg-black/75 sm:left-5"><ChevronLeft className="h-6 w-6" /></button>
            <button onClick={() => go(1)} aria-label={tr('Next photo')} className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 ring-1 ring-white/20 hover:bg-black/75 sm:right-5"><ChevronRight className="h-6 w-6" /></button>
          </>
        )}
      </div>

      <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        {/* Zoom controls: − / slider / + / reset */}
        <div className="mx-auto flex max-w-md items-center gap-2">
          <button onClick={() => zoomTo(v.s - 0.5)} disabled={v.s <= MIN} aria-label={tr('Zoom out')} className={btn}><Minus className="h-5 w-5" /></button>
          <input
            type="range" min={MIN} max={MAX} step={0.05} value={v.s}
            onChange={(e) => zoomTo(Number(e.target.value))}
            aria-label={tr('Zoom')}
            className="h-2 min-w-0 flex-1 cursor-pointer accent-brand-500"
          />
          <button onClick={() => zoomTo(v.s + 0.5)} disabled={v.s >= MAX} aria-label={tr('Zoom in')} className={btn}><Plus className="h-5 w-5" /></button>
          <button onClick={() => zoomTo(1)} disabled={v.s === 1} aria-label={tr('Reset zoom')} className="flex h-11 min-w-[4.5rem] items-center justify-center gap-1 rounded-full bg-white/10 px-3 text-sm font-semibold tabular-nums hover:bg-white/20 disabled:opacity-60">
            {v.s > 1 && <RotateCcw className="h-3.5 w-3.5" />}{pct}%
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-white/50">{tr('Pinch or use the slider to zoom · drag to move around')}</p>
        {n > 1 && (
          <div className="mt-3 flex justify-center gap-2 overflow-x-auto">
            {images.map((src, k) => (
              <button key={src} onClick={() => { setV({ s: 1, x: 0, y: 0 }); setI(k) }} className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white p-1 transition ${k === i ? 'ring-2 ring-brand-500' : 'opacity-50 hover:opacity-100'}`}>
                <img src={imgUrl(src, 160)} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
