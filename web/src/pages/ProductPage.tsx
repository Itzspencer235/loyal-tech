import { useT } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ChevronRight, GitCompareArrows, Heart, Maximize2, Minus, MessageCircle, PackageX, Plus, ShieldCheck, ShoppingCart, Star, Truck, RefreshCw } from 'lucide-react'
import { supabase, PRODUCT_SELECT, type Product, type Review } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useTitle } from '../lib/hooks'
import { conditionLabel, imgUrl, rwf, timeAgo, productUrl, waLink } from '../lib/format'
import { Countdown, Empty, ProductCard, ProductImage, Stars } from '../components/ui'
import { pricing } from '../lib/pricing'
import Lightbox from '../components/Lightbox'

function ReviewForm({ productId, onDone }: { productId: number; onDone: () => void }) {
  const tr = useT()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [name, setName] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rating) return setErr(tr('Please choose a star rating.'))
    if (name.trim().length < 2) return setErr(tr('Please enter your name.'))
    setBusy(true); setErr('')
    const { error } = await supabase.from('reviews').insert({ product_id: productId, rating, name: name.trim(), comment: comment.trim() || null })
    setBusy(false)
    if (error) return setErr(tr('Could not submit your review. Please try again.'))
    onDone()
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h3 className="text-lg font-bold">{tr('Write a review')}</h3>
      <div>
        <span className="label">{tr('Your rating')}</span>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button type="button" key={i} onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} aria-label={`${i} stars`}>
              <Star className={`h-8 w-8 transition ${(hover || rating) >= i ? 'fill-gold-400 text-gold-400' : 'fill-slate-100 text-slate-300'}`} />
            </button>
          ))}
        </div>
      </div>
      <div><label className="label" htmlFor="rv-name">{tr('Name')}</label><input id="rv-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></div>
      <div><label className="label" htmlFor="rv-c">{tr('Your experience (optional)')}</label><textarea id="rv-c" className="input min-h-28" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} /></div>
      {err && <p className="text-sm font-medium text-red-600">{err}</p>}
      <button disabled={busy} className="btn-dark w-full">{busy ? 'Submitting…' : 'Submit review'}</button>
      <p className="text-xs text-slate-500">{tr('Reviews appear after a quick check by our team.')}</p>
    </form>
  )
}

export default function ProductPage() {
  const tr = useT()
  const { slug } = useParams()
  const { addToCart, toggleWish, inWishlist, settings, inCompare, toggleCompare } = useStore()
  const [p, setP] = useState<Product | null | undefined>(undefined)
  const [reviews, setReviews] = useState<Review[]>([])
  const [related, setRelated] = useState<Product[]>([])
  const [img, setImg] = useState(0)
  const [full, setFull] = useState(false)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState<'specs' | 'reviews'>('specs')
  const [submitted, setSubmitted] = useState(false)
  useTitle(p?.name ?? 'Product')

  useEffect(() => {
    setP(undefined); setImg(0); setQty(1); setSubmitted(false)
    supabase.from('products').select(PRODUCT_SELECT).eq('slug', slug!).maybeSingle().then(({ data }) => {
      const prod = data as Product | null
      setP(prod)
      if (!prod) return
      supabase.from('reviews').select('*').eq('product_id', prod.id).eq('approved', true).order('created_at', { ascending: false })
        .then(({ data }) => setReviews((data as Review[]) ?? []))
      if (prod.category_id)
        supabase.from('products').select(PRODUCT_SELECT).eq('category_id', prod.category_id).neq('id', prod.id).limit(4)
          .then(({ data }) => setRelated((data as Product[]) ?? []))
    })
  }, [slug])

  if (p === undefined) return <div className="container-x py-24"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /></div>
  if (p === null) return <div className="container-x py-24"><Empty icon={PackageX} title={tr('Product not found')} text={tr('This product may have been sold out or removed.')} action={<Link to="/shop" className="btn-dark">{tr('Back to shop')}</Link>} /></div>

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const { price, old, discount, flash, endsAt } = pricing(p)
  const warranty = (p.warranty ?? '').trim() || (settings.default_warranty ?? '').trim()
  const wished = inWishlist(p.id)
  const specs = (p.specs ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
  const waText = `${tr("Hello Loyal Tech, I'm interested in:")}\n*${p.name}*\n${tr('Price')}: ${rwf(price)}\n${tr('Qty')}: ${qty}\n${productUrl(p.slug)}${p.images[0] ? `\n📷 ${p.images[0]}` : ''}`

  return (
    <div className="container-x py-8">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        <Link to="/" className="hover:text-brand-700">{tr('Home')}</Link><ChevronRight className="h-4 w-4" />
        <Link to="/shop" className="hover:text-brand-700">{tr('Shop')}</Link><ChevronRight className="h-4 w-4" />
        {p.categories && <><Link to={`/shop?category=${p.categories.slug}`} className="hover:text-brand-700">{p.categories.name}</Link><ChevronRight className="h-4 w-4" /></>}
        <span className="truncate text-slate-800">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="card relative aspect-square overflow-hidden p-8">
            {p.images.length > 0 ? (
              <button type="button" onClick={() => setFull(true)} aria-label={tr('View full screen')} className="group block h-full w-full cursor-zoom-in">
                <ProductImage width={1200} product={{ ...p, images: [p.images[img]] }} />
                <span className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-navy-900/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition group-hover:bg-navy-900">
                  <Maximize2 className="h-3.5 w-3.5" /> {tr('Full screen')}
                </span>
              </button>
            ) : <ProductImage width={1200} product={p} />}
            {discount > 0 && <span className="pointer-events-none absolute left-5 top-5 rounded-full bg-red-500 px-3 py-1 text-sm font-bold text-white">{flash ? `${tr('Flash sale')} ` : ''}-{discount}%</span>}
          </div>
          {full && <Lightbox images={p.images} start={img} alt={p.name} onClose={(i) => { setImg(i); setFull(false) }} />}
          {p.images.length > 1 && (
            <div className="mt-4 grid grid-cols-5 gap-3">
              {p.images.map((src, i) => (
                <button key={src} onClick={() => setImg(i)} className={`card aspect-square overflow-hidden p-2 ${i === img ? '!border-brand-600 ring-2 ring-brand-100' : ''}`}>
                  <img src={imgUrl(src, 200)} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {p.brand && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-600">{p.brand}</span>}
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${p.condition === 'new' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{tr(conditionLabel[p.condition])}</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">{p.name}</h1>
          <button onClick={() => setTab('reviews')} className="mt-3 flex items-center gap-2 text-sm text-slate-600">
            <Stars value={avg} /> {reviews.length ? `${avg.toFixed(1)} · ${tr(reviews.length > 1 ? '{n} reviews' : '{n} review', { n: reviews.length })}` : tr('No reviews yet — be the first')}
          </button>
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="whitespace-nowrap text-3xl font-extrabold text-navy-900 sm:text-4xl">{rwf(price)}</span>
            {old && <span className="whitespace-nowrap text-lg text-slate-400 line-through">{rwf(old)}</span>}
          </div>
          {flash && endsAt && <div className="mt-3"><Countdown endsAt={endsAt} /></div>}
          <p className={`mt-3 flex items-center gap-2 text-sm font-semibold ${p.stock > 0 ? 'text-green-700' : 'text-red-600'}`}>
            <span className={`h-2 w-2 rounded-full ${p.stock > 0 ? 'bg-green-500' : 'bg-red-500'}`} />
            {p.stock > 0 ? (p.stock <= 3 ? tr('Only {n} left in stock', { n: p.stock }) : tr('In stock')) : tr('Out of stock — ask us for availability')}
          </p>
          {warranty && <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-50 px-3.5 py-1.5 text-sm font-semibold text-green-700"><ShieldCheck className="h-4 w-4" /> {warranty}</p>}
          {p.description && <p className="mt-6 leading-relaxed text-slate-600">{p.description}</p>}

          {p.stock > 0 && (
            <div className="mt-8 flex items-center gap-4">
              <span className="text-sm font-semibold text-slate-700">{tr('Quantity')}</span>
              <div className="flex items-center rounded-xl border border-slate-300 bg-white">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-11 w-11 place-items-center" aria-label={tr('Decrease')}><Minus className="h-4 w-4" /></button>
                <span className="w-10 text-center font-bold">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(p.stock, q + 1))} className="grid h-11 w-11 place-items-center" aria-label={tr('Increase')}><Plus className="h-4 w-4" /></button>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <button disabled={p.stock < 1} onClick={() => addToCart(p, qty)} className="btn-primary !py-3.5"><ShoppingCart className="h-5 w-5" /> {tr('Add to cart')}</button>
            <a href={waLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer" className="btn-whatsapp !py-3.5"><MessageCircle className="h-5 w-5" /> {tr('Order on WhatsApp')}</a>
            <button onClick={() => toggleWish(p)} className={`btn-outline !py-3.5 ${wished ? '!border-red-200 !text-red-500' : ''}`} aria-label={tr('Wishlist')}>
              <Heart className={`h-5 w-5 ${wished ? 'fill-red-500' : ''}`} />
            </button>
          </div>
          {settings.enable_compare && (
            <button onClick={() => toggleCompare(p)} className={`mt-3 inline-flex items-center gap-2 text-sm font-semibold ${inCompare(p.id) ? 'text-brand-700' : 'text-slate-500 hover:text-brand-700'}`}>
              <GitCompareArrows className="h-4 w-4" /> {inCompare(p.id) ? tr('Added to compare — tap to remove') : tr('Compare with other products')}
            </button>
          )}

          <div className="mt-8 grid gap-3 rounded-2xl bg-slate-100/70 p-5 text-sm sm:grid-cols-3">
            <span className="flex items-center gap-2 font-medium text-slate-700"><ShieldCheck className="h-5 w-5 text-brand-600" /> {tr('Tested & genuine')}</span>
            <span className="flex items-center gap-2 font-medium text-slate-700"><Truck className="h-5 w-5 text-brand-600" /> {tr('Kigali delivery')}</span>
            <span className="flex items-center gap-2 font-medium text-slate-700"><RefreshCw className="h-5 w-5 text-brand-600" /> {tr('Exchange accepted')}</span>
          </div>
        </div>
      </div>

      <div className="mt-14">
        <div className="flex gap-2 border-b border-slate-200">
          {(['specs', 'reviews'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-5 py-3 text-sm font-bold ${tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t === 'specs' ? tr('Specifications') : `${tr('Reviews')} (${reviews.length})`}
            </button>
          ))}
        </div>
        {tab === 'specs' ? (
          <div className="card mt-6 max-w-3xl divide-y divide-slate-100">
            {specs.length ? specs.map((s) => {
              const [k, ...v] = s.split(':')
              return (
                <div key={s} className="flex items-start gap-3 px-6 py-3.5 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  {v.length ? <><span className="w-40 shrink-0 font-semibold text-slate-700">{k}</span><span className="text-slate-600">{v.join(':').trim()}</span></> : <span className="text-slate-700">{s}</span>}
                </div>
              )
            }) : <p className="px-6 py-5 text-sm text-slate-500">{tr('Ask us on WhatsApp for full specifications.')}</p>}
          </div>
        ) : (
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="space-y-4">
              {reviews.length > 0 && (
                <div className="card flex items-center gap-6 p-6">
                  <span className="text-5xl font-extrabold text-navy-900">{avg.toFixed(1)}</span>
                  <div><Stars value={avg} size={20} /><p className="mt-1 text-sm text-slate-500">{tr(reviews.length > 1 ? 'Based on {n} reviews' : 'Based on {n} review', { n: reviews.length })}</p></div>
                </div>
              )}
              {reviews.length === 0 && <p className="card p-6 text-slate-500">{tr('No reviews yet. Bought this product? Share your experience.')}</p>}
              {reviews.map((r) => (
                <div key={r.id} className="card p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-navy-900 font-bold text-white">{r.name[0]?.toUpperCase()}</span>
                      <div><p className="font-semibold">{r.name}</p><Stars value={r.rating} size={13} /></div>
                    </div>
                    <span className="text-xs text-slate-400">{timeAgo(r.created_at)}</span>
                  </div>
                  {r.comment && <p className="mt-4 leading-relaxed text-slate-600">{r.comment}</p>}
                </div>
              ))}
            </div>
            {submitted ? (
              <div className="card flex flex-col items-center p-8 text-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-green-50 text-green-600"><Check className="h-7 w-7" /></span><h3 className="mt-4 text-lg font-bold">{tr('Thank you!')}</h3><p className="mt-1 text-sm text-slate-500">{tr('Your review will appear once approved.')}</p></div>
            ) : <ReviewForm productId={p.id} onDone={() => setSubmitted(true)} />}
          </div>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-extrabold tracking-tight text-navy-900">{tr('You may also like')}</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </div>
  )
}
