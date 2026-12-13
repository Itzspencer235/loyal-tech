import { Link, useLocation } from 'react-router-dom'
import { GitCompareArrows, X } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { ProductImage } from './ui'

/** Appears at the bottom while products are ticked for comparison. */
export default function CompareBar() {
  const tr = useT()
  const { compare, toggleCompare, clearCompare, settings } = useStore()
  const { pathname } = useLocation()
  if (!settings.enable_compare || compare.length === 0 || pathname.startsWith('/compare') || pathname.startsWith('/cart') || pathname.startsWith('/checkout') || pathname.includes('/admin')) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur">
      <div className="container-x flex items-center gap-3 py-3 pr-24 sm:pr-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {compare.map((p) => (
            <div key={p.id} className="relative h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white p-1">
              <ProductImage product={p} width={120} />
              <button onClick={() => toggleCompare(p)} aria-label={tr('Remove')} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-slate-700 text-white"><X className="h-3 w-3" /></button>
            </div>
          ))}
          <span className="hidden text-xs text-slate-500 sm:inline">{tr('{n} of 3 selected', { n: compare.length })}</span>
        </div>
        <button onClick={clearCompare} className="hidden text-xs font-semibold text-slate-500 underline sm:block">{tr('Clear all')}</button>
        <Link to="/compare" className={`btn-primary !px-4 !py-2.5 text-sm ${compare.length < 2 ? 'pointer-events-none opacity-50' : ''}`}><GitCompareArrows className="h-4 w-4" /> {tr('Compare')} ({compare.length})</Link>
      </div>
    </div>
  )
}
