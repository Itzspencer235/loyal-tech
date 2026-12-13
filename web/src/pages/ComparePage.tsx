import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GitCompareArrows, ShoppingCart, X } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { useTitle } from '../lib/hooks'
import { PRODUCT_SELECT, supabase, type Product } from '../lib/supabase'
import { conditionLabel, rwf } from '../lib/format'
import { pricing } from '../lib/pricing'
import { parseSpecs } from '../lib/specs'
import { Empty, PageHeader, ProductImage } from '../components/ui'

export default function ComparePage() {
  const tr = useT()
  useTitle('Compare products')
  const { compare, toggleCompare, clearCompare, addToCart, settings } = useStore()
  const [fresh, setFresh] = useState<Product[] | null>(null)
  const ids = compare.map((c) => c.id).join(',')

  // Always compare the latest prices and stock, not what was saved on the phone.
  useEffect(() => {
    if (!ids) { setFresh([]); return }
    supabase.from('products').select(PRODUCT_SELECT).in('id', ids.split(',').map(Number)).then(({ data }) => setFresh((data as Product[]) ?? []))
  }, [ids])

  const items = useMemo(() => compare.map((c) => fresh?.find((f) => f.id === c.id)).filter(Boolean) as Product[], [compare, fresh])
  const labels = useMemo(() => {
    const seen: string[] = []
    items.forEach((p) => parseSpecs(p.specs).forEach(([k]) => { if (k && !seen.some((s) => s.toLowerCase() === k.toLowerCase())) seen.push(k) }))
    return seen
  }, [items])
  const specOf = (p: Product, label: string) => parseSpecs(p.specs).find(([k]) => k.toLowerCase() === label.toLowerCase())?.[1] ?? '—'
  const best = items.length > 1 ? Math.min(...items.map((p) => pricing(p).price)) : null

  if (!settings.enable_compare) {
    return <div className="container-x py-20"><Empty icon={GitCompareArrows} title={tr('Compare is not available')} text="" action={<Link to="/shop" className="btn-primary">{tr('Go to shop')}</Link>} /></div>
  }

  return (
    <>
      <PageHeader art="laptop" eyebrow={tr('Compare')} title={tr('Compare products')} text={tr('See prices and specifications side by side.')} />
      <div className="container-x py-10">
        {items.length === 0 ? (
          <Empty icon={GitCompareArrows} title={tr('Nothing to compare yet')} text={tr('Tick "Compare" on 2 or 3 products in the shop to see them side by side.')} action={<Link to="/shop" className="btn-primary">{tr('Browse products')}</Link>} />
        ) : (
          <>
            <div className="mb-4 flex justify-end"><button onClick={clearCompare} className="text-sm font-semibold text-slate-500 underline hover:text-slate-800">{tr('Clear all')}</button></div>
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 w-28 bg-white p-4 text-left align-bottom text-xs font-bold uppercase tracking-wider text-slate-400 sm:w-40" />
                    {items.map((p) => {
                      const { price, old } = pricing(p)
                      return (
                        <th key={p.id} className="min-w-[200px] border-l border-slate-100 p-4 text-left align-top font-normal">
                          <div className="relative">
                            <button onClick={() => toggleCompare(p)} aria-label={tr('Remove')} className="absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500"><X className="h-4 w-4" /></button>
                            <Link to={`/product/${p.slug}`} className="block h-32 w-full"><ProductImage product={p} /></Link>
                            <Link to={`/product/${p.slug}`} className="mt-3 line-clamp-2 block font-semibold leading-snug text-navy-900 hover:text-brand-700">{p.name}</Link>
                            <p className="mt-1.5 text-lg font-extrabold text-navy-900">{rwf(price)}{old && <span className="ml-2 text-xs font-normal text-slate-400 line-through">{rwf(old)}</span>}</p>
                            {best === price && <span className="mt-1 inline-block rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-bold text-green-700">{tr('Lowest price')}</span>}
                            <button disabled={p.stock < 1} onClick={() => addToCart(p)} className="btn-dark mt-3 w-full !py-2.5 !text-xs"><ShoppingCart className="h-4 w-4" /> {p.stock < 1 ? tr('Sold out') : tr('Add to cart')}</button>
                          </div>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody className="[&_td]:border-l [&_td]:border-t [&_td]:border-slate-100 [&_td]:p-4 [&_th]:border-t [&_th]:border-slate-100 [&_th]:p-4">
                  {([
                    [tr('Brand'), (p: Product) => p.brand ?? '—'],
                    [tr('Condition'), (p: Product) => tr(conditionLabel[p.condition])],
                    [tr('Availability'), (p: Product) => (p.stock > 0 ? tr('In stock') : tr('Out of stock'))],
                    [tr('Warranty'), (p: Product) => (p.warranty ?? '').trim() || settings.default_warranty || '—'],
                  ] as [string, (p: Product) => string][]).map(([label, fn]) => (
                    <tr key={label}><th className="sticky left-0 bg-white text-left text-xs font-bold uppercase tracking-wider text-slate-500">{label}</th>{items.map((p) => <td key={p.id}>{fn(p)}</td>)}</tr>
                  ))}
                  {labels.map((label) => {
                    const vals = items.map((p) => specOf(p, label))
                    const differs = new Set(vals.map((v) => v.toLowerCase())).size > 1
                    return (
                      <tr key={label}>
                        <th className="sticky left-0 bg-white text-left text-xs font-bold uppercase tracking-wider text-slate-500">{label}</th>
                        {vals.map((v, i) => <td key={i} className={differs ? 'bg-amber-50/50 font-medium' : ''}>{v}</td>)}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {items.length > 1 && labels.length > 0 && <p className="mt-3 text-xs text-slate-500">{tr('Highlighted rows are where the products differ.')}</p>}
          </>
        )}
      </div>
    </>
  )
}
