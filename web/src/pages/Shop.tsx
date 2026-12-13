import { useT } from '../lib/i18n'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { supabase, PRODUCT_SELECT, type Product } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useRatings, useTitle } from '../lib/hooks'
import { conditionLabel } from '../lib/format'
import { pricing } from '../lib/pricing'
import { facets, sortBySize, type Facets } from '../lib/specs'
import { Empty, PageHeader, ProductCard, ProductSkeleton } from '../components/ui'

const SORTS = { newest: 'Newest first', 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low', name: 'Name A–Z' } as const

export default function Shop() {
  const tr = useT()
  const [params, setParams] = useSearchParams()
  const { categories, settings } = useStore()
  const ratings = useRatings()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const brand = params.get('brand') ?? ''
  const condition = params.get('condition') ?? ''
  const sort = (params.get('sort') ?? 'newest') as keyof typeof SORTS
  const inStock = params.get('stock') === '1'
  const ram = params.get('ram') ?? ''
  const storage = params.get('storage') ?? ''
  const cpu = params.get('cpu') ?? ''
  const screen = params.get('screen') ?? ''
  const minPrice = Number(params.get('min') ?? '') || 0
  const maxPrice = Number(params.get('max') ?? '') || 0
  const useSpecFilters = settings.enable_filters

  const catName = categories.find((c) => c.slug === category)?.name
  useTitle(catName ?? 'Shop')

  useEffect(() => {
    supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false })
      .then(({ data }) => setProducts((data as Product[]) ?? []))
  }, [])

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
  }

  const brands = useMemo(() => [...new Set((products ?? []).map((p) => p.brand).filter(Boolean) as string[])].sort(), [products])

  const fx = useMemo(() => new Map((products ?? []).map((p) => [p.id, facets(p)])), [products])
  // Only offer values that exist in the current category (so a filter never leads to an empty page).
  const options = useMemo(() => {
    const pool = (products ?? []).filter((p) => !category || p.categories?.slug === category)
    const pick = (k: keyof Facets) => [...new Set(pool.map((p) => fx.get(p.id)?.[k]).filter(Boolean) as string[])]
    const prices = pool.map((p) => pricing(p).price)
    return {
      ram: pick('ram').sort(sortBySize), storage: pick('storage').sort(sortBySize), cpu: pick('processor').sort(),
      screen: pick('screen').sort((a, b) => parseFloat(a) - parseFloat(b)),
      lo: prices.length ? Math.min(...prices) : 0, hi: prices.length ? Math.max(...prices) : 0,
    }
  }, [products, fx, category])

  const list = useMemo(() => {
    if (!products) return null
    const needle = q.toLowerCase()
    const out = products.filter((p) =>
      (!useSpecFilters || (
        (!ram || fx.get(p.id)?.ram === ram) && (!storage || fx.get(p.id)?.storage === storage) &&
        (!cpu || fx.get(p.id)?.processor === cpu) && (!screen || fx.get(p.id)?.screen === screen) &&
        (!minPrice || pricing(p).price >= minPrice) && (!maxPrice || pricing(p).price <= maxPrice)
      )) &&
      (!category || p.categories?.slug === category) &&
      (!brand || p.brand === brand) &&
      (!condition || p.condition === condition) &&
      (!inStock || p.stock > 0) &&
      (!needle || `${p.name} ${p.brand ?? ''} ${p.description ?? ''} ${p.specs ?? ''} ${p.categories?.name ?? ''}`.toLowerCase().includes(needle)),
    )
    const sorted = [...out]
    if (sort === 'price-asc') sorted.sort((a, b) => pricing(a).price - pricing(b).price)
    if (sort === 'price-desc') sorted.sort((a, b) => pricing(b).price - pricing(a).price)
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name))
    return sorted
  }, [products, q, category, brand, condition, sort, inStock, useSpecFilters, fx, ram, storage, cpu, screen, minPrice, maxPrice])

  const active = [q && `“${q}”`, catName, brand, condition && tr(conditionLabel[condition as keyof typeof conditionLabel]), inStock && tr('In stock'),
    useSpecFilters && ram && `${ram} RAM`, useSpecFilters && storage && `${storage} ${tr('storage')}`, useSpecFilters && cpu, useSpecFilters && screen && `${screen} ${tr('screen')}`,
    useSpecFilters && (minPrice || maxPrice) && `${minPrice ? minPrice.toLocaleString('en-US') : '0'} – ${maxPrice ? maxPrice.toLocaleString('en-US') : '∞'} RWF`].filter(Boolean)

  const Filters = (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{tr('Category')}</h3>
        <div className="space-y-1">
          <button onClick={() => set('category', '')} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${!category ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700 hover:bg-slate-50'}`}>{tr('All products')}</button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => set('category', c.slug)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${category === c.slug ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700 hover:bg-slate-50'}`}>{tr(c.name)}</button>
          ))}
        </div>
      </div>
      {brands.length > 0 && (
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{tr('Brand')}</h3>
          <select value={brand} onChange={(e) => set('brand', e.target.value)} className="input !py-2.5">
            <option value="">{tr('All brands')}</option>
            {brands.map((b) => <option key={b}>{b}</option>)}
          </select>
        </div>
      )}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{tr('Condition')}</h3>
        <div className="flex flex-wrap gap-2">
          {(['', 'new', 'refurbished', 'used'] as const).map((c) => (
            <button key={c} onClick={() => set('condition', c)} className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${condition === c ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}>
              {c ? tr(conditionLabel[c]) : tr('Any')}
            </button>
          ))}
        </div>
      </div>
      {useSpecFilters && (
        <>
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{tr('Price (RWF)')}</h3>
            <div className="flex items-center gap-2">
              <input type="number" inputMode="numeric" min={0} step={10000} placeholder={options.lo ? String(options.lo) : tr('Min')} value={minPrice || ''} onChange={(e) => set('min', e.target.value)} className="input !px-3 !py-2.5 text-sm" aria-label={tr('Min')} />
              <span className="text-slate-400">–</span>
              <input type="number" inputMode="numeric" min={0} step={10000} placeholder={options.hi ? String(options.hi) : tr('Max')} value={maxPrice || ''} onChange={(e) => set('max', e.target.value)} className="input !px-3 !py-2.5 text-sm" aria-label={tr('Max')} />
            </div>
          </div>
          {([['ram', 'RAM', options.ram, ram], ['storage', 'Storage', options.storage, storage], ['cpu', 'Processor', options.cpu, cpu], ['screen', 'Screen size', options.screen, screen]] as const).map(([key, label, opts, val]) =>
            opts.length > 0 && (
              <div key={key}>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{tr(label)}</h3>
                <div className="flex flex-wrap gap-2">
                  {opts.map((o) => (
                    <button key={o} onClick={() => set(key, val === o ? '' : o)} aria-pressed={val === o} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${val === o ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}`}>{o}</button>
                  ))}
                </div>
              </div>
            ),
          )}
        </>
      )}
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
        <input type="checkbox" checked={inStock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} className="h-4 w-4 accent-brand-600" /> {tr('In stock only')}
      </label>
    </div>
  )

  return (
    <>
      <PageHeader art="laptop" eyebrow={tr('Shop')} title={catName ? tr(catName) : tr('All products')} text={tr('Genuine laptops, computers and accessories with clear prices in RWF. Add to cart or ask us on WhatsApp.')} />
      <div className="container-x py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => set('q', e.target.value)} placeholder={tr('Search products…')} className="input pl-11" />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowFilters(true)} className="btn-outline lg:hidden"><SlidersHorizontal className="h-4 w-4" /> {tr('Filters')}</button>
            <select value={sort} onChange={(e) => set('sort', e.target.value)} className="input !w-auto">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{tr(v)}</option>)}
            </select>
          </div>
        </div>
        {active.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">{tr('Filtered by:')}</span>
            {active.map((a) => <span key={String(a)} className="rounded-full bg-brand-50 px-3 py-1 font-medium text-brand-700">{a}</span>)}
            <button onClick={() => setParams({}, { replace: true })} className="ml-1 font-semibold text-slate-500 underline hover:text-slate-800">{tr('Clear all')}</button>
          </div>
        )}
        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block"><div className="card sticky top-36 p-5">{Filters}</div></aside>
          <div>
            {list && <p className="mb-4 text-sm text-slate-500">{tr(list.length === 1 ? '{n} product' : '{n} products', { n: list.length })}</p>}
            {list === null ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <ProductSkeleton key={i} />)}</div>
            ) : list.length === 0 ? (
              <Empty icon={Search} title={tr('No products found')} text={tr('Try another search or filter — or ask us on WhatsApp, we can source almost anything.')} action={<button onClick={() => setParams({})} className="btn-dark">{tr('Show all products')}</button>} />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">{list.map((p) => <ProductCard key={p.id} p={p} rating={ratings[p.id]} />)}</div>
            )}
          </div>
        </div>
      </div>
      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setShowFilters(false)} />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85%] overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between"><h2 className="text-lg font-bold">{tr('Filters')}</h2><button onClick={() => setShowFilters(false)} aria-label={tr('Close')}><X className="h-5 w-5" /></button></div>
            {Filters}
            <button onClick={() => setShowFilters(false)} className="btn-primary mt-8 w-full">{tr('Show {n} results', { n: list?.length ?? '' })}</button>
          </div>
        </div>
      )}
    </>
  )
}
