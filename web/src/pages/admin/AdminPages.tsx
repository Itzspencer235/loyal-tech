import { sniffImage } from '../../lib/imageCheck'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, Mail, Check, FileDown, PackageSearch, Share2, Sparkles, Eye, EyeOff, ImagePlus, Inbox, Loader2, MessageCircle, Package, Pencil, Plus, Search, ShoppingBag, Star, Trash2, TrendingUp, X,
} from 'lucide-react'
import { IS_DEMO, callStorefront, supabase, PRODUCT_SELECT, type Order, type Product, type ProductRequest, type Review, type Settings } from '../../lib/supabase'
import { useStore } from '../../lib/store'
import { conditionLabel, imgUrl, rwf, slugify, timeAgo, waLink } from '../../lib/format'
import { ProductImage, Stars } from '../../components/ui'
import { ADMIN } from '../../lib/adminPath'
import { downloadInvoice } from '../../lib/invoice'
import { paymentLabel } from '../../lib/payment'
import { ShareDialog } from './AdminExtras'

const STATUS_STYLE: Record<Order['status'], string> = {
  new: 'bg-blue-50 text-blue-700', confirmed: 'bg-amber-50 text-amber-700', ready: 'bg-violet-50 text-violet-700', completed: 'bg-green-50 text-green-700', cancelled: 'bg-slate-100 text-slate-500',
}
const toWa = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '250')

function Title({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">{title}</h1>{text && <p className="mt-1 text-slate-500">{text}</p>}</div>
      {action}
    </div>
  )
}

/* ---------------- Dashboard ---------------- */
export function AdminDashboard() {
  const { settings } = useStore()
  const [d, setD] = useState<{ products: number; low: Product[]; orders: Order[]; pendingReviews: number; messages: number; requests: number } | null>(null)
  useEffect(() => {
    Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('products').select(PRODUCT_SELECT).lte('stock', settings.low_stock_threshold).order('stock'),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('approved', false),
      supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('handled', false),
      supabase.from('product_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    ]).then(([p, low, o, r, m, rq]) => setD({ products: p.count ?? 0, low: (low.data as Product[]) ?? [], orders: (o.data as Order[]) ?? [], pendingReviews: r.count ?? 0, messages: m.count ?? 0, requests: rq.count ?? 0 }))
  }, [settings.low_stock_threshold])
  if (!d) return <Loader2 className="h-8 w-8 animate-spin text-brand-600" />

  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0)
  const monthOrders = d.orders.filter((o) => new Date(o.created_at) >= month && o.status !== 'cancelled')
  const revenue = d.orders.filter((o) => o.status === 'completed' && new Date(o.created_at) >= month).reduce((s, o) => s + o.total, 0)
  const newOrders = d.orders.filter((o) => o.status === 'new').length

  const stats = [
    { icon: ShoppingBag, label: 'New orders', value: newOrders, to: `${ADMIN}/orders`, c: 'bg-blue-50 text-blue-600' },
    { icon: TrendingUp, label: 'Sales this month', value: rwf(revenue), sub: `${monthOrders.length} orders`, to: `${ADMIN}/orders`, c: 'bg-green-50 text-green-600' },
    { icon: PackageSearch, label: 'New product requests', value: d.requests, to: `${ADMIN}/requests`, c: 'bg-violet-50 text-violet-600' },
    { icon: Star, label: 'Reviews to approve', value: d.pendingReviews, to: `${ADMIN}/reviews`, c: 'bg-amber-50 text-amber-600' },
    { icon: Inbox, label: 'Unread messages', value: d.messages, to: `${ADMIN}/messages`, c: 'bg-pink-50 text-pink-600' },
  ]

  return (
    <>
      <Title title="Dashboard" text="Overview of your shop." action={<Link to={`${ADMIN}/products?new=1`} className="btn-primary"><Plus className="h-4 w-4" /> Add product</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(({ icon: Icon, label, value, sub, to, c }) => (
          <Link key={label} to={to} className="card flex items-center gap-4 p-5 transition hover:shadow-lg">
            <span className={`grid h-12 w-12 place-items-center rounded-xl ${c}`}><Icon className="h-6 w-6" /></span>
            <span><span className="block text-sm text-slate-500">{label}</span><span className="block text-xl font-extrabold text-navy-900">{value}</span>{sub && <span className="text-xs text-slate-400">{sub}</span>}</span>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Latest orders</h2><Link to={`${ADMIN}/orders`} className="text-sm font-semibold text-brand-700">See all</Link></div>
          {d.orders.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No orders yet. They will appear here as soon as customers check out.</p> : (
            <div className="divide-y divide-slate-100">
              {d.orders.slice(0, 6).map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span><b>{o.order_number}</b> · {o.customer_name}<span className="block text-xs text-slate-400">{timeAgo(o.created_at)}</span></span>
                  <span className="text-right"><b>{rwf(o.total)}</b><span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[o.status]}`}>{o.status}</span></span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4 text-amber-500" /> Low stock</h2>
          {d.low.length === 0 ? <p className="text-sm text-slate-500">All products are well stocked. ({d.products} products)</p> : (
            <div className="divide-y divide-slate-100">
              {d.low.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5 text-sm"><span className="truncate pr-3">{p.name}</span><span className={`shrink-0 font-bold ${p.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span></div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

/* ---------------- Products ---------------- */
const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined

/** Uploads a product photo to Cloudinary (signed by the storefront function), or to Supabase Storage if Cloudinary isn't configured. */
async function uploadProductImage(file: File): Promise<string> {
  const kind = await sniffImage(file)
  if (!kind) throw new Error(`“${file.name}” is not a photo. Use JPG, PNG, WebP or HEIC.`)
  if (file.size > 10 * 1024 * 1024) throw new Error(`“${file.name}” is larger than 10 MB.`)
  if (CLOUD && !IS_DEMO) {
    const sig = await callStorefront<{ timestamp: number; signature: string; api_key: string; folder: string }>({ action: 'cloudinary_sign' })
    const form = new FormData()
    form.append('file', file)
    form.append('api_key', sig.api_key)
    form.append('timestamp', String(sig.timestamp))
    form.append('signature', sig.signature)
    form.append('folder', sig.folder)
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: form })
    const data = await res.json()
    if (!res.ok || !data.secure_url) throw new Error(data?.error?.message ?? 'Upload to Cloudinary failed.')
    return data.secure_url as string
  }
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${kind.ext}`
  const { error } = await supabase.storage.from('product-images').upload(path, file, { cacheControl: '31536000', contentType: kind.mime })
  if (error) throw new Error(error.message)
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}
const toLocalInput = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); const z = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}` }
type Draft = Omit<Product, 'id' | 'created_at' | 'categories'> & { id?: number }
const emptyDraft = (): Draft => ({ name: '', slug: '', category_id: null, brand: '', description: '', specs: '', price: 0, old_price: null, condition: 'new', stock: 1, featured: false, active: true, images: [], warranty: null, sale_ends_at: null })

function ProductEditor({ initial, onClose, onSaved }: { initial: Draft; onClose: () => void; onSaved: () => void }) {
  const { categories } = useStore()
  const [d, setD] = useState<Draft>(initial)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')
  const [notes, setNotes] = useState('')
  const [ai, setAi] = useState<{ busy: boolean; verify: string[]; err: string; done: boolean }>({ busy: false, verify: [], err: '', done: false })
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))

  const writeWithAi = async () => {
    setAi({ busy: true, verify: [], err: '', done: false })
    try {
      const catSlug = categories.find((c) => c.id === d.category_id)?.slug ?? ''
      const r = await callStorefront<{ name: string; brand: string; category: string; condition: string; description: string; specs: string; verify: string[] }>({
        action: 'describe_product', images: d.images, name: d.name, brand: d.brand, category: catSlug, condition: d.condition, notes,
      })
      const cat = categories.find((c) => c.slug === r.category)
      setD((x) => ({
        ...x,
        name: r.name || x.name,
        brand: r.brand || x.brand,
        category_id: x.category_id ?? cat?.id ?? null,
        condition: (r.condition as Draft['condition']) || x.condition,
        description: r.description || x.description,
        specs: r.specs || x.specs,
      }))
      setAi({ busy: false, verify: r.verify ?? [], err: '', done: true })
    } catch (e) {
      setAi({ busy: false, verify: [], err: (e as Error).message, done: false })
    }
  }

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true); setErr('')
    const urls: string[] = []
    for (const file of Array.from(files).slice(0, 8)) {
      if (file.size > 10 * 1024 * 1024) { setErr(`${file.name} is larger than 10 MB.`); continue }
      try {
        urls.push(await uploadProductImage(file))
      } catch (e) {
        setErr((e as Error).message)
      }
    }
    setD((x) => ({ ...x, images: [...x.images, ...urls] }))
    setUploading(false)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    let slug = d.slug || slugify(d.name)
    if (!d.id) {
      const { data } = await supabase.from('products').select('slug').like('slug', `${slug}%`)
      if (data?.some((r) => r.slug === slug)) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`
    }
    const row = { ...d, slug, brand: d.brand || null, description: d.description || null, specs: d.specs || null, old_price: d.old_price || null, warranty: d.warranty?.trim() || null, sale_ends_at: d.sale_ends_at || null }
    delete (row as Partial<Draft>).id
    const { error } = d.id ? await supabase.from('products').update(row).eq('id', d.id) : await supabase.from('products').insert(row)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} />
      <form onSubmit={save} className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold">{d.id ? 'Edit product' : 'New product'}</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div>
            <span className="label">Photos</span>
            <div className="grid grid-cols-4 gap-3">
              {d.images.map((src, i) => (
                <div key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 p-1">
                  <img src={imgUrl(src, 300)} alt="" className="h-full w-full object-contain" />
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-navy-900 px-1.5 text-[10px] font-bold text-white">Main</span>}
                  <div className="absolute inset-x-1 bottom-1 hidden gap-1 group-hover:flex">
                    {i > 0 && <button type="button" onClick={() => set('images', [src, ...d.images.filter((x) => x !== src)])} className="flex-1 rounded bg-white/95 py-1 text-[10px] font-bold shadow">Make main</button>}
                    <button type="button" onClick={() => set('images', d.images.filter((x) => x !== src))} className="rounded bg-red-500 px-2 py-1 text-white shadow" aria-label="Remove photo"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
              <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 hover:border-brand-500 hover:text-brand-600">
                {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <span className="flex flex-col items-center gap-1 text-xs font-semibold"><ImagePlus className="h-6 w-6" /> Add photos</span>}
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
              </label>
            </div>
          </div>
          <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-cyan-50 p-4">
            <p className="flex items-center gap-2 font-semibold text-navy-900"><Sparkles className="h-4 w-4 text-brand-600" /> AI writer</p>
            <p className="mt-1 text-xs text-slate-600">Add photos (a shot of the model sticker helps) and a few rough notes. AI writes the name, description and specifications — using only what it can see or what you wrote.</p>
            <textarea className="input mt-3 min-h-20 !bg-white" placeholder="e.g. hp elitebook 840 g5, i5 8th gen, 8gb ram, 256 ssd, small scratch on lid, charger included" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1500} aria-label="Notes for AI" />
            <button type="button" onClick={writeWithAi} disabled={ai.busy || uploading || (!notes.trim() && !d.images.length && !d.name)} className="btn-primary mt-3 !py-2.5 !text-sm">
              {ai.busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Writing…</> : <><Sparkles className="h-4 w-4" /> {ai.done ? 'Write again' : 'Write with AI'}</>}
            </button>
            {ai.done && <p className="mt-3 text-xs font-medium text-green-700">Filled in the name, description and specifications below — read them before saving.</p>}
            {ai.verify.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="h-3.5 w-3.5" /> Please check before publishing</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5">{ai.verify.map((v) => <li key={v}>{v}</li>)}</ul>
              </div>
            )}
            {ai.err && <p className="mt-3 text-xs font-medium text-red-600">{ai.err}</p>}
          </div>
          <div><label className="label" htmlFor="p-name">Product name *</label><input id="p-name" required className="input" value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. HP EliteBook 840 G6" /></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="p-cat">Category</label>
              <select id="p-cat" className="input" value={d.category_id ?? ''} onChange={(e) => set('category_id', e.target.value ? Number(e.target.value) : null)}>
                <option value="">— None —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="p-brand">Brand</label><input id="p-brand" className="input" value={d.brand ?? ''} onChange={(e) => set('brand', e.target.value)} placeholder="HP, Lenovo, Apple…" /></div>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <div><label className="label" htmlFor="p-price">Price (RWF) *</label><input id="p-price" required type="number" min={0} className="input" value={d.price || ''} onChange={(e) => set('price', Number(e.target.value))} /></div>
            <div><label className="label" htmlFor="p-old">Old price (optional)</label><input id="p-old" type="number" min={0} className="input" value={d.old_price ?? ''} onChange={(e) => set('old_price', e.target.value ? Number(e.target.value) : null)} /></div>
            <div><label className="label" htmlFor="p-stock">Stock *</label><input id="p-stock" required type="number" min={0} className="input" value={d.stock} onChange={(e) => set('stock', Number(e.target.value))} /></div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <label className="label" htmlFor="p-sale">Flash sale ends (optional)</label>
            <input id="p-sale" type="datetime-local" className="input !bg-white" value={toLocalInput(d.sale_ends_at)} onChange={(e) => set('sale_ends_at', e.target.value ? new Date(e.target.value).toISOString() : null)} />
            <p className="mt-2 text-xs text-slate-600">For a flash sale: put the <b>sale price</b> in “Price” and the <b>normal price</b> in “Old price”. The website shows a countdown, and when the time passes it goes back to the normal price by itself.</p>
            {d.sale_ends_at && <button type="button" onClick={() => set('sale_ends_at', null)} className="mt-2 text-xs font-semibold text-red-600 underline">Remove flash sale timer</button>}
          </div>
          <div>
            <span className="label">Condition</span>
            <div className="flex flex-wrap gap-2">
              {(['new', 'refurbished', 'used'] as const).map((c) => (
                <button type="button" key={c} onClick={() => set('condition', c)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${d.condition === c ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}>{conditionLabel[c]}</button>
              ))}
            </div>
          </div>
          <div><label className="label" htmlFor="p-war">Warranty (optional)</label><input id="p-war" className="input" value={d.warranty ?? ''} onChange={(e) => set('warranty', e.target.value)} placeholder="Empty = shop default (see Settings)" maxLength={80} /></div>
          <div><label className="label" htmlFor="p-desc">Description</label><textarea id="p-desc" className="input min-h-24" value={d.description ?? ''} onChange={(e) => set('description', e.target.value)} /></div>
          <div><label className="label" htmlFor="p-specs">Specifications — one per line</label><textarea id="p-specs" className="input min-h-32 font-mono text-xs" value={d.specs ?? ''} onChange={(e) => set('specs', e.target.value)} placeholder={'Processor: Intel Core i5\nRAM: 8 GB\nStorage: 256 GB SSD'} /></div>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={d.featured} onChange={(e) => set('featured', e.target.checked)} className="h-4 w-4 accent-brand-600" /> Featured on home page</label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={d.active} onChange={(e) => set('active', e.target.checked)} className="h-4 w-4 accent-brand-600" /> Visible on website</label>
          </div>
          {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
        </div>
        <div className="flex gap-3 border-t border-slate-200 p-4">
          <button type="button" onClick={onClose} className="btn-outline flex-1">Cancel</button>
          <button disabled={busy || uploading} className="btn-primary flex-1">{busy ? 'Saving…' : 'Save product'}</button>
        </div>
      </form>
    </div>
  )
}

export function AdminProducts() {
  const { settings } = useStore()
  const [sharing, setSharing] = useState<Product | null>(null)
  const [list, setList] = useState<Product[] | null>(null)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Draft | null>(() => (new URLSearchParams(window.location.search).get('new') ? emptyDraft() : null))
  const load = useCallback(() => {
    supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false }).then(({ data }) => setList((data as Product[]) ?? []))
  }, [])
  useEffect(load, [load])

  const filtered = useMemo(() => (list ?? []).filter((p) => `${p.name} ${p.brand ?? ''}`.toLowerCase().includes(q.toLowerCase())), [list, q])

  const quick = async (p: Product, patch: Partial<Product>) => {
    setList((l) => l?.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) ?? null)
    await supabase.from('products').update(patch).eq('id', p.id)
  }
  const remove = async (p: Product) => {
    if (!IS_DEMO && !confirm(`Delete “${p.name}”? This cannot be undone.`)) return
    await supabase.from('products').delete().eq('id', p.id)
    load()
  }

  return (
    <>
      <Title title="Products" text={`${list?.length ?? '…'} products in your catalogue`} action={<button onClick={() => setEditing(emptyDraft())} className="btn-primary"><Plus className="h-4 w-4" /> Add product</button>} />
      <div className="relative mb-4 max-w-md"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="input pl-11" /></div>
      {list === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
              <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-1"><ProductImage product={p} /></div>
                      <div className="min-w-0"><p className="truncate font-semibold">{p.name}</p><p className="text-xs text-slate-500">{[p.brand, p.categories?.name, conditionLabel[p.condition]].filter(Boolean).join(' · ')}{p.images.length === 0 && <span className="ml-1 font-semibold text-amber-600">· no photo</span>}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{rwf(p.price)}</td>
                  <td className="px-4 py-3">
                    <input type="number" min={0} value={p.stock} onChange={(e) => quick(p, { stock: Math.max(0, Number(e.target.value)) })} className={`w-20 rounded-lg border px-2 py-1.5 ${p.stock === 0 ? 'border-red-300 text-red-600' : p.stock <= settings.low_stock_threshold ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-300'}`} aria-label="Stock" />
                    {p.stock > 0 && p.stock <= settings.low_stock_threshold && <span className="ml-2 text-xs font-semibold text-amber-600">Low</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => quick(p, { active: !p.active })} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${p.active ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{p.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}{p.active ? 'Visible' : 'Hidden'}</button>
                      <button onClick={() => quick(p, { featured: !p.featured })} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${p.featured ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-400'}`}><Star className={`h-3 w-3 ${p.featured ? 'fill-amber-500' : ''}`} />Featured</button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => setSharing(p)} className="grid h-9 w-9 place-items-center rounded-lg text-green-600 hover:bg-green-50" aria-label="Share"><Share2 className="h-4 w-4" /></button>
                      <button onClick={() => setEditing({ ...p })} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => remove(p)} className="grid h-9 w-9 place-items-center rounded-lg text-red-500 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="flex flex-col items-center gap-2 py-12 text-slate-500"><Package className="h-8 w-8" /> No products found.</p>}
        </div>
      )}
      {sharing && <ShareDialog product={sharing} settings={settings} onClose={() => setSharing(null)} />}
      {editing && <ProductEditor initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </>
  )
}

/* ---------------- Orders ---------------- */
export function AdminOrders() {
  const [list, setList] = useState<Order[] | null>(null)
  const [filter, setFilter] = useState<'' | Order['status']>('')
  const [openId, setOpenId] = useState<string | null>(null)
  useEffect(() => {
    supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).then(({ data }) => setList((data as Order[]) ?? []))
  }, [])
  const [msg, setMsg] = useState('')
  const [note, setNote] = useState('')
  const { settings } = useStore()
  const setStatus = async (o: Order, status: Order['status']) => {
    if (status === o.status) return
    setMsg('')
    const before = o.status
    setList((l) => l?.map((x) => (x.id === o.id ? { ...x, status } : x)) ?? null)
    try {
      const r = await callStorefront<{ emailed?: boolean }>({ action: 'order_status', order_id: o.id, status, note: note.trim() || undefined })
      setNote('')
      setMsg(o.email ? (r?.emailed ? `Updated. ${o.customer_name} was told by email.` : 'Updated. The email could not be sent (check Brevo).') : 'Updated. This customer gave no email, so no email was sent — use WhatsApp.')
    } catch (e) {
      setList((l) => l?.map((x) => (x.id === o.id ? { ...x, status: before } : x)) ?? null)
      setMsg(`Could not update: ${(e as Error).message}`)
    }
  }
  const shown = (list ?? []).filter((o) => !filter || o.status === filter)

  return (
    <>
      <Title title="Orders" text="Orders placed on the website. Confirm with the customer, then mark as completed." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(['', 'new', 'confirmed', 'ready', 'completed', 'cancelled'] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${filter === s ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
            {s || 'All'} {list && <span className="opacity-60">({(s ? list.filter((o) => o.status === s) : list).length})</span>}
          </button>
        ))}
      </div>
      {msg && <p className="mb-4 rounded-xl bg-slate-100 p-3 text-sm font-medium text-slate-700">{msg}</p>}
      {list === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : shown.length === 0 ? <div className="card p-12 text-center text-slate-500">No orders here yet.</div> : (
        <div className="space-y-3">
          {shown.map((o) => (
            <div key={o.id} className="card overflow-hidden">
              <button onClick={() => setOpenId(openId === o.id ? null : o.id)} className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 p-5 text-left">
                <span className="font-extrabold text-navy-900">{o.order_number}</span>
                <span className="flex-1 text-sm"><b>{o.customer_name}</b> · {o.phone}<span className="block text-xs text-slate-400">{timeAgo(o.created_at)} · {o.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'} · {paymentLabel(o.payment_method).split(' (')[0]}<span className="block font-mono">{o.invoice_no}</span></span></span>
                <span className="font-bold">{rwf(o.total)}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${STATUS_STYLE[o.status]}`}>{o.status}</span>
              </button>
              {openId === o.id && (
                <div className="grid gap-6 border-t border-slate-100 bg-slate-50/60 p-5 md:grid-cols-2">
                  <div className="space-y-2 text-sm">
                    {o.order_items?.map((i) => <div key={i.id} className="flex justify-between"><span>{i.name} × {i.qty}</span><b>{rwf(i.price * i.qty)}</b></div>)}
                    {(o.discount ?? 0) > 0 && <div className="flex justify-between text-green-700"><span>Promo {o.promo_code}</span><span>− {rwf(o.discount ?? 0)}</span></div>}
                    <div className="flex justify-between border-t border-slate-200 pt-2 font-bold"><span>Total</span><span>{rwf(o.total)}</span></div>
                  </div>
                  <div className="space-y-2 text-sm text-slate-600">
                    {o.email && <p>Email: <a className="text-brand-700" href={`mailto:${o.email}`}>{o.email}</a></p>}
                    {o.address && <p>Address: {o.address}</p>}
                    {o.notes && <p>Notes: {o.notes}</p>}
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Message for the customer (optional, goes in the email)" className="input !py-2 text-sm" maxLength={300} />
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button onClick={() => downloadInvoice({ number: o.order_number, invoiceNo: o.invoice_no, payment: o.payment_method, date: o.created_at, status: o.status, customer: { name: o.customer_name, phone: o.phone, email: o.email, address: o.address }, fulfilment: o.fulfilment, items: (o.order_items ?? []).map((i) => ({ name: i.name, qty: i.qty, price: i.price })), subtotal: o.subtotal ?? o.total + (o.discount ?? 0), discount: o.discount ?? 0, promo: o.promo_code, total: o.total, shop: { phone: settings.phone, email: settings.email, address: settings.address, whatsapp: settings.whatsapp }, warranty: settings.default_warranty })} className="btn-outline !px-4 !py-2"><FileDown className="h-4 w-4" /> Invoice</button>
                      <a href={waLink(toWa(o.phone), `Hello ${o.customer_name}, this is Loyal Tech about your order ${o.order_number} (${rwf(o.total)}).`)} target="_blank" rel="noreferrer" className="btn-whatsapp !px-4 !py-2"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
                      <select value={o.status} onChange={(e) => setStatus(o, e.target.value as Order['status'])} className="input !w-auto !py-2">
                        {(['new', 'confirmed', 'ready', 'completed', 'cancelled'] as const).map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/* ---------------- Reviews ---------------- */
export function AdminReviews() {
  const [list, setList] = useState<(Review & { products: { name: string; slug: string } | null })[] | null>(null)
  const load = useCallback(() => {
    supabase.from('reviews').select('*, products(name, slug)').order('approved').order('created_at', { ascending: false }).then(({ data }) => setList((data as never) ?? []))
  }, [])
  useEffect(load, [load])
  const approve = async (id: number, approved: boolean) => { await supabase.from('reviews').update({ approved }).eq('id', id); load() }
  const remove = async (id: number) => { if (IS_DEMO || confirm('Delete this review?')) { await supabase.from('reviews').delete().eq('id', id); load() } }

  return (
    <>
      <Title title="Reviews" text="Customer reviews appear on the website only after you approve them." />
      {list === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : list.length === 0 ? <div className="card p-12 text-center text-slate-500">No reviews yet.</div> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((r) => (
            <div key={r.id} className={`card p-5 ${!r.approved ? 'border-amber-300 ring-2 ring-amber-50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-semibold">{r.name} <span className="text-xs font-normal text-slate-400">· {timeAgo(r.created_at)}</span></p><Stars value={r.rating} size={14} /></div>
                {!r.approved && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Pending</span>}
              </div>
              {r.products && <Link to={`/product/${r.products.slug}`} target="_blank" className="mt-2 block text-xs font-semibold text-brand-700">{r.products.name}</Link>}
              {r.comment && <p className="mt-3 text-sm text-slate-600">{r.comment}</p>}
              <div className="mt-4 flex gap-2">
                {r.approved ? <button onClick={() => approve(r.id, false)} className="btn-outline !px-3 !py-2 text-xs"><EyeOff className="h-3.5 w-3.5" /> Hide</button>
                  : <button onClick={() => approve(r.id, true)} className="btn-primary !px-3 !py-2 text-xs"><Check className="h-3.5 w-3.5" /> Approve</button>}
                <button onClick={() => remove(r.id)} className="btn-outline !px-3 !py-2 text-xs !text-red-600"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/* ---------------- Messages ---------------- */
type Msg = { id: number; name: string; phone: string | null; email: string | null; subject: string | null; message: string; handled: boolean; created_at: string }
export function AdminMessages() {
  const [list, setList] = useState<Msg[] | null>(null)
  const load = useCallback(() => {
    supabase.from('contact_messages').select('*').order('handled').order('created_at', { ascending: false }).then(({ data }) => setList((data as Msg[]) ?? []))
  }, [])
  useEffect(load, [load])
  const mark = async (m: Msg) => { await supabase.from('contact_messages').update({ handled: !m.handled }).eq('id', m.id); load() }

  return (
    <>
      <Title title="Messages" text="Enquiries sent through the contact page." />
      {list === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : list.length === 0 ? <div className="card p-12 text-center text-slate-500">No messages yet.</div> : (
        <div className="space-y-3">
          {list.map((m) => (
            <div key={m.id} className={`card p-5 ${m.handled ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{m.name} {m.subject && <span className="ml-2 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">{m.subject}</span>}</p>
                <span className="text-xs text-slate-400">{timeAgo(m.created_at)}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{m.message}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                {m.phone && <a href={waLink(toWa(m.phone), `Hello ${m.name}, this is Loyal Tech replying to your message.`)} target="_blank" rel="noreferrer" className="btn-whatsapp !px-3 !py-2 text-xs"><MessageCircle className="h-3.5 w-3.5" /> {m.phone}</a>}
                {m.email && <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject ?? 'Your message')}`} className="btn-outline !px-3 !py-2 text-xs">{m.email}</a>}
                <button onClick={() => mark(m)} className="btn-outline !px-3 !py-2 text-xs"><Check className="h-3.5 w-3.5" /> {m.handled ? 'Mark unread' : 'Mark as handled'}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/* ---------------- Settings ---------------- */
function EmailTest() {
  const [st, setSt] = useState<{ busy?: boolean; ok?: boolean; text?: string }>({})
  const run = async () => {
    setSt({ busy: true })
    try {
      const r = await callStorefront<{ ok: boolean; to: string; reason: string }>({ action: 'email_test' })
      setSt(r.ok ? { ok: true, text: `Sent to ${r.to}. Check that inbox (and Spam).` } : { ok: false, text: r.reason || 'The email could not be sent.' })
    } catch (e) { setSt({ ok: false, text: (e as Error).message }) }
  }
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <p className="font-bold">Email check</p>
      <p className="mt-1 text-sm text-slate-500">Order and request emails go out through Brevo. Press the button to send a test email to the shop address above and see what is wrong if it fails.</p>
      <button type="button" onClick={run} disabled={st.busy} className="btn-outline mt-3 !py-2">{st.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send test email</button>
      {st.text && <p className={`mt-3 rounded-xl p-3 text-sm font-medium ${st.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{st.text}</p>}
    </div>
  )
}

function GeminiKeys() {
  type K = { slot: number; status: string; code?: number; hint?: string }
  const [st, setSt] = useState<{ busy?: boolean; keys?: K[]; err?: string }>({})
  const run = async () => {
    setSt({ busy: true })
    try {
      const r = await callStorefront<{ keys: K[] }>({ action: 'gemini_status' })
      setSt({ keys: r.keys })
    } catch (e) { setSt({ err: (e as Error).message }) }
  }
  const label: Record<string, [string, string]> = {
    working: ['Working', 'bg-green-50 text-green-700'], limited: ['Limit reached', 'bg-amber-50 text-amber-700'],
    invalid: ['Invalid or blocked', 'bg-red-50 text-red-700'], empty: ['Not added', 'bg-slate-100 text-slate-500'], error: ['Could not test', 'bg-red-50 text-red-700'],
  }
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <p className="font-bold">AI keys (Gemini)</p>
      <p className="mt-1 text-sm text-slate-500">Up to 5 keys. When one reaches its limit the shop switches to the next and rests the limited one for an hour. Add them in Supabase, Edge Functions, Secrets, as GEMINI_API_KEY, GEMINI_API_KEY_2, GEMINI_API_KEY_3, GEMINI_API_KEY_4 and GEMINI_API_KEY_5.</p>
      <button type="button" onClick={run} disabled={st.busy} className="btn-outline mt-3 !py-2">{st.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Test all keys</button>
      {st.err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{st.err}</p>}
      {st.keys && (
        <ul className="mt-3 space-y-2">
          {st.keys.map((k) => { const [t, c] = label[k.status] ?? label.error; return (
            <li key={k.slot} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 text-sm">
              <span className="font-semibold">Key {k.slot}{k.hint ? <span className="ml-2 font-normal text-slate-400">{k.hint}</span> : null}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c}`}>{t}</span>
            </li>) })}
        </ul>
      )}
    </div>
  )
}

export function AdminSettings() {
  const [s, setS] = useState<Settings | null>(null)
  const [saved, setSaved] = useState(false)
  useEffect(() => { supabase.from('settings').select('*').eq('id', 1).single().then(({ data }) => setS(data as Settings)) }, [])
  if (!s) return <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
  type TextKey = 'whatsapp' | 'phone' | 'email' | 'address' | 'hours' | 'instagram' | 'announcement' | 'default_warranty'
  const fields: [TextKey, string, string?][] = [
    ['whatsapp', 'WhatsApp number (international format, digits only)', '250783566715'],
    ['phone', 'Phone number shown on the website'],
    ['email', 'Email (receives order & message notifications)'],
    ['address', 'Shop address'],
    ['hours', 'Opening hours'],
    ['instagram', 'Instagram username'],
    ['announcement', 'Announcement bar (leave empty to hide)'],
    ['default_warranty', 'Default warranty shown on products', '3 months shop warranty'],
  ]
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    await supabase.from('settings').update({ ...s, announcement: s.announcement || null }).eq('id', 1)
    setSaved(true); setTimeout(() => setSaved(false), 2500)
  }
  return (
    <>
      <Title title="Settings" text="Contact details shown across the website." />
      <form onSubmit={save} className="card max-w-2xl space-y-5 p-6">
        {fields.map(([k, label, ph]) => (
          <div key={k}><label className="label" htmlFor={`s-${k}`}>{label}</label><input id={`s-${k}`} className="input" placeholder={ph} value={(s[k] as string | null) ?? ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></div>
        ))}
        <div>
          <label className="label" htmlFor="s-low">Low-stock alert: warn me when a product has this many left or fewer</label>
          <input id="s-low" type="number" min={0} max={50} className="input" value={s.low_stock_threshold} onChange={(e) => setS({ ...s, low_stock_threshold: Math.max(0, Number(e.target.value)) })} />
        </div>
        <EmailTest />
        <GeminiKeys />
        <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
          <p className="font-bold">Website features <span className="font-normal text-slate-500">— switch off if you do not want them</span></p>
          {([['enable_filters', 'Shop filters (RAM, storage, processor, screen, price)'], ['enable_compare', 'Compare products side by side']] as const).map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium">
              <span>{label}</span>
              <button type="button" role="switch" aria-checked={s[k]} onClick={() => setS({ ...s, [k]: !s[k] })} className={`relative h-7 w-12 shrink-0 rounded-full transition ${s[k] ? 'bg-brand-600' : 'bg-slate-300'}`}>
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${s[k] ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </label>
          ))}
        </div>
        <button className="btn-primary">{saved ? <><Check className="h-4 w-4" /> Saved</> : 'Save settings'}</button>
      </form>
    </>
  )
}

/* ---------------- Product requests ---------------- */
const REQ_STATUS: Record<ProductRequest['status'], string> = {
  new: 'bg-blue-50 text-blue-700', sourcing: 'bg-amber-50 text-amber-700', quoted: 'bg-violet-50 text-violet-700', done: 'bg-green-50 text-green-700', declined: 'bg-slate-100 text-slate-500',
}

function RequestCard({ r, onChange }: { r: ProductRequest; onChange: (patch: Partial<ProductRequest>, note?: string) => void }) {
  const [note, setNote] = useState('')
  const [urls, setUrls] = useState<string[]>([])
  const [big, setBig] = useState<string | null>(null)
  const [quote, setQuote] = useState(r.quote_price ? String(r.quote_price) : '')
  useEffect(() => {
    Promise.all(r.photos.map((p) => supabase.storage.from('request-photos').createSignedUrl(p, 3600).then(({ data }) => data?.signedUrl ?? '')))
      .then((u) => setUrls(u.filter(Boolean)))
  }, [r.photos])
  const msg = r.quote_price
    ? `Hello ${r.name}, this is Loyal Tech about your request ${r.request_number} (${r.item}). We have it for ${rwf(r.quote_price)}. Shall we reserve it for you?`
    : `Hello ${r.name}, this is Loyal Tech about your request ${r.request_number} (${r.item}).`
  return (
    <div className={`card p-5 ${r.status === 'new' ? 'ring-2 ring-blue-100' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-400">{r.request_number} · {timeAgo(r.created_at)}</p>
          <h3 className="mt-1 text-lg font-bold text-navy-900">{r.item}</h3>
          <p className="text-sm text-slate-600"><b>{r.name}</b> · {r.phone}{r.email ? ` · ${r.email}` : ''}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${REQ_STATUS[r.status]}`}>{r.status}</span>
      </div>
      {urls.length > 0 && (
        <div className="mt-4 flex gap-2 overflow-x-auto">
          {urls.map((u) => <button key={u} onClick={() => setBig(u)} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200"><img src={u} alt="Customer photo" className="h-full w-full object-cover" /></button>)}
        </div>
      )}
      {r.details && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{r.details}</p>}
      {r.ai_summary && <p className="mt-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-800"><b>AI reading:</b> {r.ai_summary}</p>}
      <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
        <span>Budget: <b className="text-navy-900">{r.budget ? rwf(r.budget) : '—'}</b></span>
        <span>Condition: <b className="capitalize text-navy-900">{r.condition ?? 'any'}</b></span>
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Message for the customer (optional, goes in the email)" maxLength={300} className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500" htmlFor={`q-${r.id}`}>Your price (RWF)</label>
          <input id={`q-${r.id}`} inputMode="numeric" value={quote} onChange={(e) => setQuote(e.target.value.replace(/\D/g, ''))}
            onBlur={() => { const v = quote ? Number(quote) : null; if (v !== r.quote_price) onChange({ quote_price: v, ...(v && r.status === 'new' ? { status: 'quoted' } : {}) }) }}
            className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <select value={r.status} onChange={(e) => { onChange({ status: e.target.value as ProductRequest['status'] }, note.trim() || undefined); setNote('') }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Status">
          {(['new', 'sourcing', 'quoted', 'done', 'declined'] as const).map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
        <a href={waLink(toWa(r.phone), msg)} target="_blank" rel="noreferrer" className="btn-whatsapp !rounded-lg !px-4 !py-2 text-xs"><MessageCircle className="h-4 w-4" /> Reply on WhatsApp</a>
      </div>
      {big && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={() => setBig(null)}>
          <img src={big} alt="Customer photo" className="max-h-[90vh] max-w-full rounded-xl" />
          <button className="absolute right-5 top-5 text-white" aria-label="Close"><X className="h-7 w-7" /></button>
        </div>
      )}
    </div>
  )
}

export function AdminRequests() {
  const [list, setList] = useState<ProductRequest[] | null>(null)
  const [filter, setFilter] = useState<'' | ProductRequest['status']>('')
  useEffect(() => {
    supabase.from('product_requests').select('*').order('created_at', { ascending: false }).then(({ data }) => setList((data as ProductRequest[]) ?? []))
  }, [])
  const [msg, setMsg] = useState('')
  const patch = async (r: ProductRequest, p: Partial<ProductRequest>, note?: string) => {
    setMsg('')
    setList((l) => l?.map((x) => (x.id === r.id ? { ...x, ...p } : x)) ?? null)
    try {
      const out = await callStorefront<{ emailed?: boolean; reason?: string; hasEmail?: boolean }>({ action: 'request_status', request_id: r.id, status: p.status, quote_price: p.quote_price, note })
      if (p.status && p.status !== r.status) setMsg(!out.hasEmail ? 'Updated. This customer gave no email, so none was sent — use WhatsApp.' : out.emailed ? `Updated. ${r.name} was told by email.` : `Updated, but the email was not sent. ${out.reason ?? ''}`)
    } catch (e) {
      setList((l) => l?.map((x) => (x.id === r.id ? r : x)) ?? null)
      setMsg(`Could not update: ${(e as Error).message}`)
    }
  }
  const shown = (list ?? []).filter((r) => !filter || r.status === filter)
  return (
    <>
      <Title title="Product requests" text="Customers asking for products you don't list yet — with their photos and budget." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(['', 'new', 'sourcing', 'quoted', 'done', 'declined'] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${filter === s ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
            {s || 'All'} {list && <span className="opacity-60">({(s ? list.filter((r) => r.status === s) : list).length})</span>}
          </button>
        ))}
      </div>
      {msg && <p className="mb-4 rounded-xl bg-slate-100 p-3 text-sm font-medium text-slate-700">{msg}</p>}
      {list === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : shown.length === 0 ? <div className="card p-12 text-center text-slate-500">No requests here yet.</div> : (
        <div className="grid gap-4 xl:grid-cols-2">{shown.map((r) => <RequestCard key={r.id} r={r} onChange={(p, n) => patch(r, p, n)} />)}</div>
      )}
    </>
  )
}
