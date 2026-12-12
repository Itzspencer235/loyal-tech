import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { imgUrl } from '../lib/format'
import { useT } from '../lib/i18n'

// Full-screen photo viewer: swipe or arrows to change photo, tap / double-tap to zoom, ✕ or Esc to close.
export default function Lightbox({ images, start, alt, onClose }: { images: string[]; start: number; alt: string; onClose: (i: number) => void }) {
  const tr = useT()
  const [i, setI] = useState(start)
  const [zoom, setZoom] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const n = images.length
  const go = (d: number) => { setZoom(false); setI((v) => (v + d + n) % n) }

  useEffect(() => {
    const html = document.documentElement
    html.classList.add('lock-scroll')
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(i)
      else if (e.key === 'ArrowRight' && n > 1) go(1)
      else if (e.key === 'ArrowLeft' && n > 1) go(-1)
    }
    window.addEventListener('keydown', key)
    return () => { html.classList.remove('lock-scroll'); window.removeEventListener('keydown', key) }
  })

  // When zooming in, centre on the point that was tapped.
  const toggleZoom = (e?: React.MouseEvent) => {
    const el = scroller.current
    if (zoom || !el) { setZoom(false); return }
    const r = el.getBoundingClientRect()
    const fx = e ? (e.clientX - r.left) / r.width : 0.5
    const fy = e ? (e.clientY - r.top) / r.height : 0.5
    setZoom(true)
    requestAnimationFrame(() => { el.scrollLeft = fx * el.scrollWidth - r.width / 2; el.scrollTop = fy * el.scrollHeight - r.height / 2 })
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[80] flex flex-col bg-neutral-950 text-white" style={{ height: '100dvh' }}>
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="text-sm font-medium text-white/70">{n > 1 ? `${i + 1} / ${n}` : ''}</span>
        <div className="flex items-center gap-2">
          <button onClick={() => toggleZoom()} aria-label={zoom ? tr('Zoom out') : tr('Zoom in')} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            {zoom ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
          </button>
          <button onClick={() => onClose(i)} aria-label={tr('Close')} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-6 w-6" /></button>
        </div>
      </div>

      <div
        ref={scroller}
        className={`relative min-h-0 flex-1 ${zoom ? 'overflow-auto' : 'overflow-hidden'}`}
        onClick={(e) => { if (e.target === e.currentTarget && !zoom) onClose(i) }}
        onTouchStart={(e) => { if (!zoom && e.touches.length === 1) touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => {
          const t = touch.current; touch.current = null
          if (!t || zoom || n < 2) return
          const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1)
          else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) onClose(i)
        }}
      >
        <img
          key={images[i]}
          src={imgUrl(images[i], 2000)}
          alt={alt}
          onClick={toggleZoom}
          draggable={false}
          className={zoom
            ? 'block h-auto w-[220%] max-w-none cursor-zoom-out select-none lg:w-[160%]'
            : 'absolute inset-0 m-auto h-full w-full cursor-zoom-in select-none object-contain p-2 sm:p-6'}
        />
        {n > 1 && !zoom && (
          <>
            <button onClick={() => go(-1)} aria-label={tr('Previous photo')} className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 ring-1 ring-white/20 hover:bg-black/75 sm:left-5"><ChevronLeft className="h-6 w-6" /></button>
            <button onClick={() => go(1)} aria-label={tr('Next photo')} className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 ring-1 ring-white/20 hover:bg-black/75 sm:right-5"><ChevronRight className="h-6 w-6" /></button>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          {images.map((src, k) => (
            <button key={src} onClick={() => { setZoom(false); setI(k) }} className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white p-1 transition ${k === i ? 'ring-2 ring-brand-500' : 'opacity-50 hover:opacity-100'}`}>
              <img src={imgUrl(src, 160)} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
