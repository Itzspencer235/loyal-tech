import { useT } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, Heart, Lock, MessageCircle, Minus, Plus, ShoppingBag, ShoppingCart, Store, Trash2, Truck } from 'lucide-react'
import { callStorefront, PRODUCT_SELECT, supabase, type Product } from '../lib/supabase'
import { useStore, type CartItem } from '../lib/store'
import { useTitle } from '../lib/hooks'
import { rwf, productUrl, waLink } from '../lib/format'
import { Empty, PageHeader } from '../components/ui'

function Thumb({ image, name }: { image: string | null; name: string }) {
  return (
    <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
      {image ? <img src={image} alt={name} className="h-full w-full object-contain" /> : <ShoppingBag className="h-7 w-7 text-slate-300" />}
    </div>
  )
}

export function CartPage() {
  const tr = useT()
  useTitle('Your cart')
  const { cart, setQty, removeFromCart, cartTotal, settings } = useStore()
  const waText = `Hello Loyal Tech, I'd like to order:\n${cart.map((i) => `• ${i.name} × ${i.qty} — ${rwf(i.price * i.qty)}\n  ${productUrl(i.slug)}${i.image ? `\n  📷 ${i.image}` : ''}`).join('\n')}\n*Total: ${rwf(cartTotal)}*`

  return (
    <>
      <PageHeader art="none" eyebrow={tr('Cart')} title={tr('Your shopping cart')} />
      <div className="container-x py-10">
        {cart.length === 0 ? (
          <Empty icon={ShoppingCart} title={tr('Your cart is empty')} text={tr('Browse our laptops, accessories and more — add items to your cart to order.')} action={<Link to="/shop" className="btn-primary">{tr('Start shopping')}</Link>} />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="card divide-y divide-slate-100">
              {cart.map((i) => (
                <div key={i.id} className="flex flex-wrap items-center gap-4 p-5">
                  <Thumb image={i.image} name={i.name} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${i.slug}`} className="font-semibold hover:text-brand-700">{i.name}</Link>
                    <p className="mt-1 text-sm text-slate-500">{rwf(i.price)} each</p>
                  </div>
                  <div className="flex items-center rounded-xl border border-slate-300">
                    <button onClick={() => setQty(i.id, i.qty - 1)} className="grid h-10 w-10 place-items-center" aria-label={tr('Decrease')}><Minus className="h-4 w-4" /></button>
                    <span className="w-8 text-center font-bold">{i.qty}</span>
                    <button onClick={() => setQty(i.id, i.qty + 1)} className="grid h-10 w-10 place-items-center" aria-label={tr('Increase')}><Plus className="h-4 w-4" /></button>
                  </div>
                  <span className="w-32 text-right font-bold text-navy-900">{rwf(i.price * i.qty)}</span>
                  <button onClick={() => removeFromCart(i.id)} className="grid h-10 w-10 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-500" aria-label={tr('Remove')}><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <div className="p-5"><Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft className="h-4 w-4" /> {tr('Continue shopping')}</Link></div>
            </div>
            <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-36">
              <h2 className="text-lg font-bold">{tr('Order summary')}</h2>
              <div className="flex justify-between text-sm text-slate-600"><span>{tr('Subtotal ({n} items)', { n: cart.reduce((s, i) => s + i.qty, 0) })}</span><span>{rwf(cartTotal)}</span></div>
              <div className="flex justify-between text-sm text-slate-600"><span>{tr('Delivery')}</span><span>{tr('Confirmed on call')}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-extrabold text-navy-900"><span>{tr('Total')}</span><span>{rwf(cartTotal)}</span></div>
              <Link to="/checkout" className="btn-primary w-full !py-3.5">{tr('Checkout')} <ArrowRight className="h-4 w-4" /></Link>
              <a href={waLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer" className="btn-whatsapp w-full !py-3.5"><MessageCircle className="h-5 w-5" /> {tr('Send cart on WhatsApp')}</a>
              <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> {tr('Pay on pickup, delivery or Mobile Money')}</p>
            </aside>
          </div>
        )}
      </div>
    </>
  )
}

export function CheckoutPage() {
  const tr = useT()
  useTitle('Checkout')
  const { cart, cartTotal, clearCart, profile, session } = useStore()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', phone: '', email: '', fulfilment: 'pickup', address: '', notes: '' })
  useEffect(() => {
    if (profile) setF((x) => ({ ...x, name: x.name || profile.full_name || '', phone: x.phone || profile.phone || '', email: x.email || profile.email || session?.user.email || '' }))
  }, [profile, session])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })

  if (cart.length === 0) return <div className="container-x py-20"><Empty icon={ShoppingCart} title={tr('Nothing to check out')} text={tr('Your cart is empty.')} action={<Link to="/shop" className="btn-primary">{tr('Go to shop')}</Link>} /></div>

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const res = await callStorefront<{ order_number: string; total: number; items: { name: string; qty: number; price: number }[] }>({
        action: 'place_order',
        customer: f,
        items: cart.map((i) => ({ product_id: i.id, qty: i.qty })),
      })
      clearCart()
      nav('/order-success', { state: { ...res, customer: f } })
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader art="none" eyebrow={tr('Checkout')} title={tr('Complete your order')} text={tr("No online payment needed — we'll call or WhatsApp you to confirm and arrange payment.")} />
      <form onSubmit={submit} className="container-x grid gap-8 py-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card space-y-5 p-6">
            <h2 className="text-lg font-bold">{tr('Your details')}</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div><label className="label" htmlFor="c-name">{tr('Full name *')}</label><input id="c-name" required className="input" value={f.name} onChange={upd('name')} /></div>
              <div><label className="label" htmlFor="c-phone">{tr('Phone / WhatsApp *')}</label><input id="c-phone" required type="tel" placeholder="078 000 0000" className="input" value={f.phone} onChange={upd('phone')} /></div>
            </div>
            <div><label className="label" htmlFor="c-email">{tr('Email (for order confirmation)')}</label><input id="c-email" type="email" className="input" value={f.email} onChange={upd('email')} /></div>
          </div>
          <div className="card space-y-5 p-6">
            <h2 className="text-lg font-bold">{tr('How do you want to receive it?')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {([['pickup', Store, 'Pick up at the shop', 'Behind BK Headquarters, Kigali'], ['delivery', Truck, 'Deliver to me', 'Fee confirmed by phone']] as const).map(([v, Icon, t, d]) => (
                <label key={v} className={`flex cursor-pointer gap-4 rounded-xl border-2 p-4 transition ${f.fulfilment === v ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200 hover:border-slate-300'}`}>
                  <input type="radio" name="fulfilment" value={v} checked={f.fulfilment === v} onChange={upd('fulfilment')} className="sr-only" />
                  <Icon className={`h-6 w-6 ${f.fulfilment === v ? 'text-brand-600' : 'text-slate-400'}`} />
                  <span><span className="block font-semibold">{tr(t)}</span><span className="text-sm text-slate-500">{tr(d)}</span></span>
                </label>
              ))}
            </div>
            {f.fulfilment === 'delivery' && <div><label className="label" htmlFor="c-addr">{tr('Delivery address *')}</label><input id="c-addr" required className="input" placeholder={tr('District, sector, street / landmark')} value={f.address} onChange={upd('address')} /></div>}
            <div><label className="label" htmlFor="c-notes">{tr('Notes (optional)')}</label><textarea id="c-notes" className="input min-h-24" placeholder={tr('Preferred time, questions about the product…')} value={f.notes} onChange={upd('notes')} /></div>
          </div>
        </div>
        <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-36">
          <h2 className="text-lg font-bold">{tr('Your order')}</h2>
          <div className="space-y-3">
            {cart.map((i: CartItem) => (
              <div key={i.id} className="flex justify-between gap-3 text-sm"><span className="text-slate-600">{i.name} <b className="text-slate-800">× {i.qty}</b></span><span className="shrink-0 font-semibold">{rwf(i.price * i.qty)}</span></div>
            ))}
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-extrabold text-navy-900"><span>{tr('Total')}</span><span>{rwf(cartTotal)}</span></div>
          {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
          <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Placing order…' : 'Place order'}</button>
          <p className="text-center text-xs text-slate-500">{tr('By placing your order you agree to be contacted by Loyal Tech about this order.')}</p>
        </aside>
      </form>
    </>
  )
}

type SuccessState = { order_number: string; total: number; items: { name: string; qty: number; price: number }[]; customer: { name: string; fulfilment: string; address: string } }

export function OrderSuccessPage() {
  const tr = useT()
  useTitle('Order received')
  const { settings } = useStore()
  const s = useLocation().state as SuccessState | null
  if (!s) return <div className="container-x py-20"><Empty icon={ShoppingBag} title={tr('No recent order')} text={tr('Head to the shop to place an order.')} action={<Link to="/shop" className="btn-primary">{tr('Go to shop')}</Link>} /></div>
  const text = `Hello Loyal Tech, I just placed order *${s.order_number}* on your website.\n${s.items.map((i) => `• ${i.name} × ${i.qty}`).join('\n')}\nTotal: ${rwf(s.total)}\nName: ${s.customer.name}\n${s.customer.fulfilment === 'delivery' ? `Delivery to: ${s.customer.address}` : 'Pickup at the shop'}`
  return (
    <div className="container-x py-16">
      <div className="card mx-auto max-w-xl overflow-hidden text-center">
        <div className="bg-navy-900 px-8 py-10 text-white">
          <CheckCircle2 className="mx-auto h-16 w-16 text-green-400" />
          <h1 className="mt-4 text-3xl font-extrabold">{tr('Order received!')}</h1>
          <p className="mt-2 text-slate-300">{tr('Thank you, {name}. Your order number is', { name: s.customer.name.split(' ')[0] })}</p>
          <p className="mt-3 inline-block rounded-xl bg-white/10 px-5 py-2 text-2xl font-extrabold tracking-wider">{s.order_number}</p>
        </div>
        <div className="space-y-5 p-8">
          <p className="text-slate-600">{tr("We'll contact you shortly to confirm availability and payment. For the fastest response, send your order to us on WhatsApp:")}</p>
          <a href={waLink(settings.whatsapp, text)} target="_blank" rel="noreferrer" className="btn-whatsapp w-full !py-4 text-base"><MessageCircle className="h-5 w-5" /> {tr('Send order on WhatsApp')}</a>
          <div className="rounded-xl bg-slate-50 p-4 text-left text-sm">
            {s.items.map((i) => <div key={i.name} className="flex justify-between py-1"><span>{i.name} × {i.qty}</span><span className="font-semibold">{rwf(i.price * i.qty)}</span></div>)}
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-bold"><span>{tr('Total')}</span><span>{rwf(s.total)}</span></div>
          </div>
          <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft className="h-4 w-4" /> {tr('Continue shopping')}</Link>
        </div>
      </div>
    </div>
  )
}

export function WishlistPage() {
  const tr = useT()
  useTitle('Wishlist')
  const { wishlist, addToCart, toggleWish } = useStore()
  const [busy, setBusy] = useState<number | null>(null)

  const move = async (id: number) => {
    setBusy(id)
    const { data } = await supabase.from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle()
    setBusy(null)
    if (data) { addToCart(data as Product); toggleWish(data as Product) }
  }

  return (
    <>
      <PageHeader art="none" eyebrow={tr('Wishlist')} title={tr('Saved for later')} text={tr('Keep track of the products you love and come back to them anytime.')} />
      <div className="container-x py-10">
        {wishlist.length === 0 ? (
          <Empty icon={Heart} title={tr('Your wishlist is empty')} text={tr('Tap the heart on any product to save it here.')} action={<Link to="/shop" className="btn-primary">{tr('Browse products')}</Link>} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {wishlist.map((w) => (
              <div key={w.id} className="card flex items-center gap-4 p-4">
                <Thumb image={w.image} name={w.name} />
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${w.slug}`} className="line-clamp-2 font-semibold hover:text-brand-700">{w.name}</Link>
                  <p className="mt-1 font-bold text-navy-900">{rwf(w.price)}</p>
                  <div className="mt-3 flex gap-2">
                    <button disabled={busy === w.id} onClick={() => move(w.id)} className="btn-dark !px-3 !py-2 text-xs"><ShoppingCart className="h-3.5 w-3.5" /> {tr('Move to cart')}</button>
                    <button onClick={() => toggleWish({ id: w.id } as Product)} className="btn-outline !px-3 !py-2 text-xs"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
