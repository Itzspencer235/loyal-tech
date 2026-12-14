import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download, Loader2, MessageCircle, Plus, Share2, Tag, Trash2, X } from 'lucide-react'
import { supabase, type Order, type Product, type Settings } from '../../lib/supabase'
import { imgUrl, productUrl, rwf } from '../../lib/format'
import { photoFile, shareText } from '../../lib/share'
import { downloadInvoice } from '../../lib/invoice'
import { paymentLabel } from '../../lib/payment'
import { buildXlsx, downloadBlob } from '../../lib/xlsx'
import { useStore } from '../../lib/store'

function Title({ title, text }: { title: string; text?: string }) {
  return <div className="mb-6"><h1 className="text-2xl font-extrabold text-navy-900">{title}</h1>{text && <p className="mt-1 text-sm text-slate-500">{text}</p>}</div>
}

/* ---------------- Share a product (WhatsApp, Instagram, anywhere) ---------------- */
export function ShareDialog({ product, settings, onClose }: { product: Product; settings: Settings; onClose: () => void }) {
  const [text, setText] = useState(() => shareText(product, settings))
  const [files, setFiles] = useState<File[] | null>(null)
  const [picked, setPicked] = useState<boolean[]>([])
  const [copied, setCopied] = useState(false)
  const [note, setNote] = useState('')
  const shareFiles = files?.filter((_, i) => picked[i]) ?? []

  // Photos are fetched when the dialog opens: the share sheet must be opened straight from a tap.
  useEffect(() => {
    let live = true
    Promise.all(product.images.slice(0, 4).map((u, i) => photoFile(u, `${product.slug}-${i + 1}`))).then((r) => {
      if (!live) return
      const ok = r.filter(Boolean) as File[]
      setFiles(ok); setPicked(ok.map(() => true))
    })
    return () => { live = false }
  }, [product])

  const canFiles = typeof navigator !== 'undefined' && !!navigator.canShare && shareFiles.length > 0 && navigator.canShare({ files: shareFiles })
  const canShare = typeof navigator !== 'undefined' && !!navigator.share

  const sharePhotos = async () => {
    setNote('')
    try { await navigator.clipboard.writeText(text) } catch { /* ignore */ }
    try {
      await navigator.share({ files: shareFiles, text, title: product.name })
    } catch (e) { if ((e as Error).name !== 'AbortError') setNote('Sharing did not work on this device — use “Open WhatsApp” instead.') }
  }
  const shareLink = async () => {
    try { await navigator.share({ text, title: product.name }) } catch { /* cancelled */ }
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(text) } catch { /* ignore */ }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Share2 className="h-5 w-5 text-brand-600" /> Share product</h2>
          <button onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-4 overflow-y-auto p-5">
          {product.images.length > 0 && (
            <div>
              <p className="label">Photos to send {files === null && <Loader2 className="ml-1 inline h-3.5 w-3.5 animate-spin" />}</p>
              <div className="grid grid-cols-4 gap-2">
                {product.images.slice(0, 4).map((u, i) => (
                  <button key={u} type="button" onClick={() => setPicked((p) => p.map((v, j) => (j === i ? !v : v)))} disabled={!files}
                    className={`relative aspect-square overflow-hidden rounded-xl border-2 p-1 ${picked[i] ? 'border-brand-600' : 'border-slate-200 opacity-50'}`}>
                    <img src={imgUrl(u, 200)} alt="" className="h-full w-full object-contain" />
                    {picked[i] && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-white"><Check className="h-3 w-3" /></span>}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="label" htmlFor="share-text">Message (you can edit it)</label>
            <textarea id="share-text" className="input min-h-56 text-sm" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          {note && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{note}</p>}
          <div className="grid gap-2">
            {canFiles && <button onClick={sharePhotos} className="btn-whatsapp !py-3"><Share2 className="h-4 w-4" /> Share photos + details</button>}
            {!canFiles && canShare && <button onClick={shareLink} className="btn-primary !py-3"><Share2 className="h-4 w-4" /> Share…</button>}
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={canFiles ? 'btn-outline !py-3' : 'btn-whatsapp !py-3'}><MessageCircle className="h-4 w-4" /> Open WhatsApp with text &amp; link</a>
            <button onClick={copy} className="btn-outline !py-3">{copied ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> Copy details</>}</button>
          </div>
          <p className="text-xs text-slate-500">
            {canFiles
              ? 'Photos + details go together. The details are also copied, so if WhatsApp shows only photos, just paste them as the caption. Choose WhatsApp (or Instagram, Telegram…) in the list that opens.'
              : 'On a phone, “Share photos + details” sends the photos too. Here, the product link shows its photo and price as a preview in WhatsApp.'}
            {' '}Link: <span className="break-all font-mono">{productUrl(product.slug)}</span>
          </p>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Reports ---------------- */
type Row = Order & { order_items?: { name: string; qty: number; price: number; product_id: number | null }[] }
const day = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 864e5)

export function AdminReports() {
  const { settings } = useStore()
  const today = new Date()
  const [from, setFrom] = useState(day(addDays(today, -29)))
  const [to, setTo] = useState(day(today))
  const [withCancelled, setWithCancelled] = useState(false)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setRows(null)
    const start = new Date(`${from}T00:00:00`).toISOString()
    const end = new Date(`${to}T23:59:59.999`).toISOString()
    supabase.from('orders').select('*, order_items(*)').gte('created_at', start).lte('created_at', end).order('created_at', { ascending: false }).limit(5000)
      .then(({ data }) => setRows((data as Row[]) ?? []))
  }, [from, to])

  const preset = (days: number | 'month') => {
    const t = new Date()
    setTo(day(t)); setFrom(days === 'month' ? day(new Date(t.getFullYear(), t.getMonth(), 1)) : day(addDays(t, -(days - 1))))
  }

  const data = useMemo(() => {
    const list = (rows ?? []).filter((o) => withCancelled || o.status !== 'cancelled')
    const counted = list.filter((o) => o.status !== 'cancelled')
    const revenue = counted.reduce((s, o) => s + o.total, 0)
    const discounts = counted.reduce((s, o) => s + (o.discount ?? 0), 0)
    const byProduct = new Map<string, { qty: number; revenue: number }>()
    counted.forEach((o) => o.order_items?.forEach((i) => {
      const r = byProduct.get(i.name) ?? { qty: 0, revenue: 0 }
      r.qty += i.qty; r.revenue += i.qty * i.price; byProduct.set(i.name, r)
    }))
    return {
      list, counted, revenue, discounts, avg: counted.length ? revenue / counted.length : 0,
      products: [...byProduct.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.revenue - a.revenue),
    }
  }, [rows, withCancelled])

  const download = async () => {
    setBusy(true)
    try {
      const { data: stock } = await supabase.from('products').select('name, brand, stock, price, active').order('stock')
      const fmt = (s: string) => new Date(s).toLocaleString('en-GB')
      const bytes = buildXlsx([
        {
          name: 'Orders', widths: [12, 18, 22, 16, 12, 12, 14, 14, 14, 14],
          money: [6, 7, 8, 9],
          rows: [['Order', 'Date', 'Customer', 'Phone', 'Status', 'Pickup / Delivery', 'Subtotal (RWF)', 'Discount (RWF)', 'Total (RWF)', 'Promo code'],
            ...data.list.map((o) => [o.order_number, fmt(o.created_at), o.customer_name, o.phone, o.status, o.fulfilment, o.subtotal ?? o.total + (o.discount ?? 0), o.discount ?? 0, o.total, o.promo_code ?? ''])],
        },
        {
          name: 'Items', widths: [12, 18, 40, 8, 14, 14], money: [4, 5],
          rows: [['Order', 'Date', 'Product', 'Qty', 'Unit price (RWF)', 'Line total (RWF)'],
            ...data.list.flatMap((o) => (o.order_items ?? []).map((i) => [o.order_number, fmt(o.created_at), i.name, i.qty, i.price, i.qty * i.price]))],
        },
        {
          name: 'By product', widths: [40, 12, 16], money: [2],
          rows: [['Product', 'Units sold', 'Revenue (RWF)'], ...data.products.map((p) => [p.name, p.qty, p.revenue])],
        },
        {
          name: 'Stock', widths: [40, 16, 10, 14, 10], money: [3],
          rows: [['Product', 'Brand', 'In stock', 'Price (RWF)', 'Visible'], ...(stock ?? []).map((p) => [p.name, p.brand ?? '', p.stock, p.price, p.active ? 'Yes' : 'No'])],
        },
      ])
      downloadBlob(bytes, `loyal-tech-report-${from}_to_${to}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    } finally { setBusy(false) }
  }

  const card = (label: string, value: string) => <div className="card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-navy-900">{value}</p></div>
  const presets: [string, number | 'month'][] = [['Today', 1], ['7 days', 7], ['30 days', 30], ['This month', 'month']]

  return (
    <>
      <Title title="Sales report" text="Choose the dates, see the numbers, download everything as an Excel file." />
      <div className="card mb-5 space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          {presets.map(([l, v]) => <button key={l} onClick={() => preset(v)} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200">{l}</button>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="r-from">From</label><input id="r-from" type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label className="label" htmlFor="r-to">To</label><input id="r-to" type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={withCancelled} onChange={(e) => setWithCancelled(e.target.checked)} /> List cancelled orders in the Excel file (they are never counted in the money)</label>
        <button onClick={download} disabled={busy || !rows} className="btn-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download Excel report</button>
      </div>
      {rows === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {card('Orders', String(data.counted.length))}{card('Revenue', rwf(data.revenue))}{card('Average order', rwf(data.avg))}{card('Discounts given', rwf(data.discounts))}
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Sold</th><th className="px-4 py-3 text-right">Revenue</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.products.map((p) => <tr key={p.name}><td className="px-4 py-3 font-medium">{p.name}</td><td className="px-4 py-3">{p.qty}</td><td className="px-4 py-3 text-right font-semibold">{rwf(p.revenue)}</td></tr>)}
              </tbody>
            </table>
            {data.products.length === 0 && <p className="py-10 text-center text-slate-500">No sales in these dates.</p>}
          </div>
          <p className="mt-3 text-xs text-slate-500">Low-stock limit is {settings.low_stock_threshold}. The Excel file also has a Stock sheet with every product.</p>
        </>
      )}
    </>
  )
}

/* ---------------- Promo codes ---------------- */
type Promo = { id: number; code: string; kind: 'percent' | 'fixed'; value: number; min_total: number; max_uses: number | null; used_count: number; expires_at: string | null; active: boolean }

export function AdminPromos() {
  const [list, setList] = useState<Promo[] | null>(null)
  const [f, setF] = useState({ code: '', kind: 'percent' as 'percent' | 'fixed', value: '', min_total: '', max_uses: '', expires: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => supabase.from('promo_codes').select('*').order('created_at', { ascending: false }).then(({ data }) => setList((data as Promo[]) ?? []))
  useEffect(() => { load() }, [])

  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    const code = f.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    const value = Number(f.value)
    if (code.length < 3 || code.length > 24) return setErr('The code needs 3–24 letters or numbers.')
    if (!value || value <= 0) return setErr('Enter the discount amount.')
    if (f.kind === 'percent' && value > 90) return setErr('A percentage discount can be 90% at most.')
    setBusy(true)
    const { error } = await supabase.from('promo_codes').insert({
      code, kind: f.kind, value, min_total: Number(f.min_total) || 0, max_uses: f.max_uses ? Number(f.max_uses) : null,
      expires_at: f.expires ? new Date(`${f.expires}T23:59:59`).toISOString() : null,
    })
    setBusy(false)
    if (error) return setErr(error.code === '23505' ? 'This code already exists.' : error.message)
    setF({ code: '', kind: 'percent', value: '', min_total: '', max_uses: '', expires: '' }); load()
  }
  const toggle = async (p: Promo) => { setList((l) => l?.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x)) ?? null); await supabase.from('promo_codes').update({ active: !p.active }).eq('id', p.id) }
  const remove = async (p: Promo) => { if (!confirm(`Delete code ${p.code}?`)) return; await supabase.from('promo_codes').delete().eq('id', p.id); load() }
  const status = (p: Promo) => !p.active ? 'Off' : p.expires_at && new Date(p.expires_at) < new Date() ? 'Expired' : p.max_uses != null && p.used_count >= p.max_uses ? 'Used up' : 'Live'

  return (
    <>
      <Title title="Promo codes" text="Customers type a code in their cart to get a discount. Codes are checked on the server, so they cannot be faked." />
      <form onSubmit={add} className="card mb-6 max-w-2xl space-y-4 p-5">
        <p className="flex items-center gap-2 font-bold"><Tag className="h-4 w-4 text-brand-600" /> New code</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="pc-code">Code</label><input id="pc-code" className="input uppercase" placeholder="WELCOME10" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} maxLength={24} /></div>
          <div>
            <span className="label">Type</span>
            <div className="flex gap-2">
              {(['percent', 'fixed'] as const).map((k) => <button type="button" key={k} onClick={() => setF({ ...f, kind: k })} className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-semibold ${f.kind === k ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}>{k === 'percent' ? 'Percent (%)' : 'Fixed (RWF)'}</button>)}
            </div>
          </div>
          <div><label className="label" htmlFor="pc-val">{f.kind === 'percent' ? 'Discount (%)' : 'Discount (RWF)'}</label><input id="pc-val" type="number" min={1} className="input" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
          <div><label className="label" htmlFor="pc-min">Minimum order (RWF, optional)</label><input id="pc-min" type="number" min={0} className="input" value={f.min_total} onChange={(e) => setF({ ...f, min_total: e.target.value })} /></div>
          <div><label className="label" htmlFor="pc-max">Max uses (optional)</label><input id="pc-max" type="number" min={1} className="input" value={f.max_uses} onChange={(e) => setF({ ...f, max_uses: e.target.value })} /></div>
          <div><label className="label" htmlFor="pc-exp">Last day (optional)</label><input id="pc-exp" type="date" className="input" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} /></div>
        </div>
        {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
        <button disabled={busy} className="btn-primary"><Plus className="h-4 w-4" /> Create code</button>
      </form>
      {list === null ? <Loader2 className="h-8 w-8 animate-spin text-brand-600" /> : list.length === 0 ? <div className="card p-10 text-center text-slate-500">No codes yet.</div> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Discount</th><th className="px-4 py-3">Used</th><th className="px-4 py-3">Rules</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => {
                const st = status(p)
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono font-bold">{p.code}</td>
                    <td className="px-4 py-3 font-semibold">{p.kind === 'percent' ? `${p.value}%` : rwf(p.value)}</td>
                    <td className="px-4 py-3">{p.used_count}{p.max_uses != null ? ` / ${p.max_uses}` : ''}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{[p.min_total ? `min ${rwf(p.min_total)}` : '', p.expires_at ? `until ${new Date(p.expires_at).toLocaleDateString('en-GB')}` : ''].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="px-4 py-3"><button onClick={() => toggle(p)} className={`rounded-full px-3 py-1 text-xs font-bold ${st === 'Live' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{st}</button></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => remove(p)} className="grid h-9 w-9 place-items-center rounded-lg text-red-500 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Tip: click the status to switch a code on or off.</p>
    </>
  )
}

/* ---------------- Verify an invoice ---------------- */
export function AdminInvoices() {
  const { settings } = useStore()
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get('inv') ?? '')
  const [rows, setRows] = useState<InvRow[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [searched, setSearched] = useState('')

  const load = async (term: string) => {
    setBusy(true); setSearched(term.trim())
    const t = term.trim().replace(/[%,()]/g, '')
    let query = supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(t ? 20 : 15)
    if (t) query = query.or(`invoice_no.ilike.%${t}%,order_number.ilike.%${t}%,customer_name.ilike.%${t}%,phone.ilike.%${t}%`)
    const { data } = await query
    setRows((data as InvRow[]) ?? []); setBusy(false)
  }
  useEffect(() => { load(q) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const exact = rows && searched && rows.length === 1 && rows[0].invoice_no.toUpperCase() === searched.toUpperCase().replace(/\s+/g, '')
  return (
    <div>
      <Title title="Verify an invoice" text="Type or paste an invoice ID (or scan the QR code on a printed invoice) to see what was bought, when and how it was paid. You can also search by order number, customer name or phone." />
      <form onSubmit={(e) => { e.preventDefault(); load(q) }} className="mb-6 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} className="input font-mono" placeholder="INV-2026-00001-ABCD" aria-label="Invoice ID" />
        <button className="btn-primary !px-6" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check'}</button>
      </form>
      {rows && searched && rows.length === 0 && (
        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-5 text-red-800"><b>No invoice found</b> for “{searched}”. Check the ID carefully — it may be fake or mistyped.</div>
      )}
      {exact && <div className="mb-4 flex items-center gap-2 rounded-2xl border-2 border-green-200 bg-green-50 p-4 font-bold text-green-800"><Check className="h-5 w-5" /> Valid invoice — it was issued by Loyal Tech.</div>}
      <div className="space-y-3">
        {(rows ?? []).map((o) => (
          <div key={o.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-lg font-extrabold text-navy-900">{o.invoice_no}</p>
                <p className="text-sm text-slate-500">Order {o.order_number} · {new Date(o.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize">{o.status}</span>
            </div>
            <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
              <div className="space-y-1">
                <p><span className="text-slate-500">Customer:</span> <b>{o.customer_name}</b> · {o.phone}</p>
                <p><span className="text-slate-500">Payment method:</span> <b>{paymentLabel(o.payment_method)}</b></p>
                <p><span className="text-slate-500">{o.fulfilment === 'delivery' ? 'Delivery to:' : 'Collection:'}</span> {o.fulfilment === 'delivery' ? o.address : 'Pickup at the shop'}</p>
                {o.promo_code && <p><span className="text-slate-500">Promo:</span> {o.promo_code} (− {rwf(o.discount ?? 0)})</p>}
              </div>
              <div className="space-y-1">
                {o.order_items?.map((i) => <div key={i.id} className="flex justify-between gap-3"><span>{i.name} × {i.qty}</span><b>{rwf(i.price * i.qty)}</b></div>)}
                <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-extrabold"><span>Total</span><span>{rwf(o.total)}</span></div>
              </div>
            </div>
            <button className="btn-outline mt-4 !px-4 !py-2" onClick={() => downloadInvoice({
              number: o.order_number, invoiceNo: o.invoice_no, payment: o.payment_method, date: o.created_at, status: o.status,
              customer: { name: o.customer_name, phone: o.phone, email: o.email, address: o.address }, fulfilment: o.fulfilment,
              items: (o.order_items ?? []).map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
              subtotal: o.subtotal ?? o.total + (o.discount ?? 0), discount: o.discount ?? 0, promo: o.promo_code, total: o.total,
              shop: { phone: settings.phone, email: settings.email, address: settings.address, whatsapp: settings.whatsapp }, warranty: settings.default_warranty,
            })}><Download className="h-4 w-4" /> Download invoice</button>
          </div>
        ))}
      </div>
    </div>
  )
}
type InvRow = Order & { invoice_no: string }
