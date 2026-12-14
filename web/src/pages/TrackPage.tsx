import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Check, CheckCircle2, ClipboardCheck, FileDown, Loader2, MessageCircle, PackageCheck, PackageSearch, RefreshCw, Truck, XCircle } from 'lucide-react'
import { callStorefront } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { useTitle } from '../lib/hooks'
import { rwf, waLink } from '../lib/format'
import { downloadInvoice } from '../lib/invoice'
import { PageHeader } from '../components/ui'

type Tracked = {
  order: {
    order_number: string; invoice_no?: string; payment_method?: string; customer_name: string; phone: string; email: string | null; fulfilment: 'pickup' | 'delivery'; address: string | null
    total: number; subtotal: number | null; discount: number; promo_code: string | null; status: string; created_at: string
    order_items: { name: string; price: number; qty: number }[]
  }
  events: { status: string; note: string | null; created_at: string }[]
  shop: { phone: string; whatsapp: string; email: string; address: string }
}

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

type TrackedRequest = {
  request: { request_number: string; name: string; item: string; budget: number | null; condition: string | null; status: string; quote_price: number | null; admin_note: string | null; created_at: string }
  shop: { phone: string; whatsapp: string; email: string; address: string }
}

export default function TrackPage() {
  const tr = useT()
  useTitle('Track your order')
  const [params] = useSearchParams()
  const loc = useLocation()
  const { profile, settings } = useStore()
  const [num, setNum] = useState((params.get('order') ?? params.get('request') ?? '').toUpperCase())
  const [phone, setPhone] = useState(((loc.state as { phone?: string } | null)?.phone) ?? '')
  const [res, setRes] = useState<Tracked | null>(null)
  const [rreq, setRreq] = useState<TrackedRequest | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (!phone && profile?.phone) setPhone(profile.phone) }, [profile]) // eslint-disable-line react-hooks/exhaustive-deps

  const look = async (n = num, p = phone) => {
    setBusy(true); setErr('')
    try {
      if (/^\s*rq/i.test(n)) { setRes(null); setRreq(await callStorefront<TrackedRequest>({ action: 'track_request', request_number: n, phone: p })) }
      else { setRreq(null); setRes(await callStorefront<Tracked>({ action: 'track_order', order_number: n, phone: p })) }
    }
    catch (e) { setRes(null); setRreq(null); setErr((e as Error).message) }
    finally { setBusy(false) }
  }
  // Coming from the success page the phone number is already known, so show the order straight away.
  useEffect(() => { if (num && phone && (loc.state as { phone?: string } | null)?.phone) look() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const o = res?.order
  const cancelled = o?.status === 'cancelled'
  const delivery = o?.fulfilment === 'delivery'
  const steps = [
    { key: 'new', icon: ClipboardCheck, title: tr('Order received'), text: tr('We have your order and will contact you to confirm.') },
    { key: 'confirmed', icon: CheckCircle2, title: tr('Confirmed'), text: tr('Your items are reserved and being prepared.') },
    { key: 'ready', icon: delivery ? Truck : PackageCheck, title: delivery ? tr('On its way') : tr('Ready for pickup'), text: delivery ? tr('Your order is on its way to you.') : tr('Your order is waiting for you at the shop.') },
    { key: 'completed', icon: Check, title: delivery ? tr('Delivered') : tr('Collected'), text: tr('Thank you for shopping with Loyal Tech!') },
  ]
  const order = ['new', 'confirmed', 'ready', 'completed']
  const reached = o ? order.indexOf(o.status) : -1
  const at = (k: string) => res?.events.filter((e) => e.status === k).slice(-1)[0]

  return (
    <>
      <PageHeader art="laptop" eyebrow={tr('Order tracking')} title={tr('Track your order')} text={tr('Enter your order number and the phone number you used when ordering.')} />
      <div className="container-x max-w-3xl py-10">
        <form onSubmit={(e) => { e.preventDefault(); look() }} className="card grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6">
          <label className="block"><span className="label">{tr('Order or request number')}</span>
            <input value={num} onChange={(e) => setNum(e.target.value.toUpperCase())} placeholder="LT-1001 / RQ-12345" className="input" required autoCapitalize="characters" /></label>
          <label className="block"><span className="label">{tr('Phone number')}</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0788 000 000" inputMode="tel" className="input" required /></label>
          <button disabled={busy} className="btn-primary !py-3">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageSearch className="h-4 w-4" />} {tr('Track')}</button>
        </form>
        {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</p>}

        {rreq && (() => {
          const q = rreq.request
          const flow = ['new', 'sourcing', 'quoted', 'done']
          const idx = flow.indexOf(q.status)
          const declined = q.status === 'declined'
          const rs = [
            { icon: ClipboardCheck, title: tr('Request received'), text: tr('We will look for it and reply with photos and a price.') },
            { icon: PackageSearch, title: tr('We are looking for it'), text: tr('We are searching for your product.') },
            { icon: CheckCircle2, title: tr('Found — price ready'), text: q.quote_price ? `${tr('Our price')}: ${rwf(q.quote_price)}` : tr('We found it. We will send you the price.') },
            { icon: Check, title: tr('Completed'), text: tr('Thank you for shopping with Loyal Tech!') },
          ]
          return (
            <div className="mt-8 space-y-6">
              <div className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{tr('Product request')}</p><p className="text-2xl font-extrabold text-navy-900">{q.request_number}</p><p className="text-sm text-slate-600">{q.item}</p></div>
                  <button onClick={() => look()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700"><RefreshCw className="h-4 w-4" /> {tr('Refresh')}</button>
                </div>
                {declined ? (
                  <div className="mt-5 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-red-700"><XCircle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-bold">{tr('We could not find it')}</p><p className="text-sm">{tr('Tell us if you would like us to look for an alternative.')}</p></div></div>
                ) : (
                  <ol className="mt-6">
                    {rs.map((st, i) => {
                      const done = i <= idx, current = i === idx
                      return (
                        <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
                          {i < rs.length - 1 && <span className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 ${i < idx ? 'bg-brand-500' : 'bg-slate-200'}`} />}
                          <span className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full ${done ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'} ${current ? 'ring-4 ring-brand-100' : ''}`}><st.icon className="h-5 w-5" /></span>
                          <div className="min-w-0 pt-1.5"><p className={`font-bold ${done ? 'text-navy-900' : 'text-slate-400'}`}>{st.title}</p>{(current || done) && <p className="text-sm text-slate-500">{st.text}</p>}</div>
                        </li>
                      )
                    })}
                  </ol>
                )}
                {q.admin_note && <p className="mt-4 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{q.admin_note}</p>}
                <a href={waLink(rreq.shop.whatsapp, `Hello Loyal Tech, a question about my request ${q.request_number} (${q.item}).`)} target="_blank" rel="noreferrer" className="btn-whatsapp mt-5 w-full !py-3"><MessageCircle className="h-4 w-4" /> {tr('Ask about this request')}</a>
              </div>
            </div>
          )
        })()}

        {res && o && (
          <div className="mt-8 space-y-6">
            <div className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{tr('Order')}</p><p className="text-2xl font-extrabold text-navy-900">{o.order_number}</p>{o.invoice_no && <p className="mt-1 font-mono text-xs text-slate-500">{tr('Invoice ID')}: {o.invoice_no}</p>}</div>
                <button onClick={() => look()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700"><RefreshCw className="h-4 w-4" /> {tr('Refresh')}</button>
              </div>

              {cancelled ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-red-700">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <div><p className="font-bold">{tr('This order was cancelled')}</p><p className="text-sm">{tr('If this is a surprise, please contact us and we will sort it out.')}</p></div>
                </div>
              ) : (
                <ol className="mt-6">
                  {steps.map((st, i) => {
                    const done = i <= reached, current = i === reached, ev = at(st.key)
                    return (
                      <li key={st.key} className="relative flex gap-4 pb-6 last:pb-0">
                        {i < steps.length - 1 && <span className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 ${i < reached ? 'bg-brand-500' : 'bg-slate-200'}`} />}
                        <span className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full ${done ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'} ${current ? 'ring-4 ring-brand-100' : ''}`}><st.icon className="h-5 w-5" /></span>
                        <div className="min-w-0 pt-1.5">
                          <p className={`font-bold ${done ? 'text-navy-900' : 'text-slate-400'}`}>{st.title}{ev && <span className="ml-2 text-xs font-medium text-slate-400">{when(ev.created_at)}</span>}</p>
                          {(current || done) && <p className="text-sm text-slate-500">{st.text}</p>}
                          {ev?.note && <p className="mt-1 rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700">{ev.note}</p>}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>

            <div className="card p-5 sm:p-6">
              <h2 className="font-bold text-navy-900">{tr('Your items')}</h2>
              <div className="mt-3 divide-y divide-slate-100 text-sm">
                {o.order_items.map((it, i) => <div key={i} className="flex justify-between gap-4 py-2.5"><span>{it.name} × {it.qty}</span><span className="shrink-0 font-semibold">{rwf(it.price * it.qty)}</span></div>)}
                {o.discount > 0 && <div className="flex justify-between py-2.5 font-semibold text-green-700"><span>{tr('Promo discount')} ({o.promo_code})</span><span>- {rwf(o.discount)}</span></div>}
                <div className="flex justify-between pt-3 text-base font-extrabold text-navy-900"><span>{tr('Total')}</span><span>{rwf(o.total)}</span></div>
              </div>
              <p className="mt-4 text-sm text-slate-500">{delivery ? `${tr('Delivery to')}: ${o.address ?? ''}` : `${tr('Pickup at')}: ${res.shop.address}`}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button onClick={() => downloadInvoice({
                  number: o.order_number, invoiceNo: o.invoice_no, payment: o.payment_method, date: o.created_at, status: o.status.charAt(0).toUpperCase() + o.status.slice(1),
                  customer: { name: o.customer_name, phone: o.phone, email: o.email, address: o.address }, fulfilment: o.fulfilment,
                  items: o.order_items, subtotal: o.subtotal ?? o.total + o.discount, discount: o.discount, promo: o.promo_code, total: o.total,
                  shop: res.shop, warranty: settings.default_warranty,
                })} className="btn-outline !py-3"><FileDown className="h-4 w-4" /> {tr('Download invoice (PDF)')}</button>
                <a href={waLink(res.shop.whatsapp, `Hello Loyal Tech, a question about my order ${o.order_number}.`)} target="_blank" rel="noreferrer" className="btn-whatsapp !py-3"><MessageCircle className="h-4 w-4" /> {tr('Ask about this order')}</a>
              </div>
            </div>
          </div>
        )}
        {!res && !rreq && !err && <p className="mt-6 text-center text-sm text-slate-500">{tr('Lost your order number? It is in your confirmation email and on the order page. Or')} <Link to="/contact" className="font-semibold text-brand-700 underline">{tr('contact us')}</Link>.</p>}
      </div>
    </>
  )
}
