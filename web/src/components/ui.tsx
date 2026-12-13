import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '../lib/i18n'
import {
  GitCompareArrows, Heart, HardDrive, Timer, Laptop, Monitor, Mouse, ShoppingCart, Smartphone, Star, Tv, Wifi, Package, MessageCircle,
} from 'lucide-react'
import type { Product } from '../lib/supabase'
import { useStore } from '../lib/store'
import { conditionLabel, imgUrl, rwf, productUrl, waLink } from '../lib/format'
import { DeviceFor, LaptopArt, MonitorArt, KeyboardArt, MouseArt } from './Devices'
import { Reveal } from './Motion'
import { pricing } from '../lib/pricing'

/** Live countdown to the end of a flash sale. Hides itself when time is up. */
export function Countdown({ endsAt, compact = false }: { endsAt: number; compact?: boolean }) {
  const tr = useT()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t) }, [])
  const left = Math.max(0, endsAt - now)
  if (left <= 0) return null
  const d = Math.floor(left / 86400000), h = Math.floor(left / 3600000) % 24, m = Math.floor(left / 60000) % 60, s = Math.floor(left / 1000) % 60
  const two = (n: number) => String(n).padStart(2, '0')
  const text = `${d > 0 ? `${d}${tr('d')} ` : ''}${two(h)}:${two(m)}:${two(s)}`
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-red-50 font-bold tabular-nums text-red-600 ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1.5 text-sm'}`}>
      <Timer className={compact ? 'h-3 w-3' : 'h-4 w-4'} />{!compact && <span className="font-semibold">{tr('Sale ends in')}</span>} {text}
    </span>
  )
}

export const asset = (f: string) => `${import.meta.env.BASE_URL}${f}`

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const tr = useT()
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label={tr('Loyal Tech home')}>
      <img src={asset('logo-mark.webp')} alt="" className={compact ? 'h-9 w-auto' : 'h-11 w-auto sm:h-12'} />
      <span className="leading-none">
        <span className={`block font-brand text-[15px] sm:text-[17px] ${light ? 'text-white' : 'text-navy-900'}`}>LOYAL<span className={light ? 'text-brand-400' : 'text-brand-600'}> TECH</span></span>
        <span className={`mt-1.5 block text-[9px] font-semibold uppercase tracking-[.28em] ${light ? 'text-slate-400' : 'text-slate-500'}`}>{tr('Computer solutions')}</span>
      </span>
    </Link>
  )
}

const ICONS: Record<string, typeof Laptop> = {
  laptops: Laptop, desktops: Monitor, phones: Smartphone, storage: HardDrive, networking: Wifi, accessories: Mouse, 'tv-streaming': Tv,
}
export const categoryIcon = (slug?: string | null) => (slug && ICONS[slug]) || Package

export function ProductImage({ product, className = '', width = 600 }: { product: Pick<Product, 'images' | 'name'> & { categories?: { slug: string } | null }; className?: string; width?: number }) {
  const src = product.images?.[0]
  if (src) return <img src={imgUrl(src, width)} alt={product.name} loading="lazy" className={`h-full w-full object-contain ${className}`} />
  return (
    <div className={`grid h-full w-full place-items-center ${className}`}>
      <DeviceFor slug={product.categories?.slug} name={product.name} className="h-[78%] w-[78%] object-contain drop-shadow-xl" />
    </div>
  )
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} style={{ width: size, height: size }} className={i <= Math.round(value) ? 'fill-gold-400 text-gold-400' : 'fill-slate-200 text-slate-200'} />
      ))}
    </span>
  )
}

export function ProductCard({ p, rating }: { p: Product; rating?: { avg_rating: number; review_count: number } }) {
  const tr = useT()
  const { addToCart, toggleWish, inWishlist, settings, inCompare, toggleCompare } = useStore()
  const wished = inWishlist(p.id)
  const { price, old, discount, flash, endsAt } = pricing(p)
  const compared = inCompare(p.id)
  return (
    <div className="group card flex flex-col overflow-hidden transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-brand-600/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#ffffff_0%,#eef3fb_60%,#e2e9f5_100%)]">
        <div className="absolute inset-x-8 bottom-3 h-6 rounded-full bg-brand-500/0 blur-2xl transition duration-500 group-hover:bg-brand-500/25" />
        <Link to={`/product/${p.slug}`} className="block h-full p-3 sm:p-4">
          <ProductImage product={p} className="transition duration-700 group-hover:-translate-y-1 group-hover:scale-[1.06]" />
        </Link>
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
          {discount > 0 && <span className="rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white">{flash ? `${tr('Flash sale')} ` : ''}-{discount}%</span>}
          {p.condition !== 'new' && <span className="rounded-full bg-navy-900/90 px-2.5 py-1 text-[11px] font-semibold text-white">{tr(conditionLabel[p.condition])}</span>}
        </div>
        <button
          onClick={() => toggleWish(p)}
          aria-label={wished ? tr('Remove from wishlist') : tr('Add to wishlist')}
          className={`absolute right-2 top-2 grid h-8 w-8 sm:right-3 sm:top-3 sm:h-9 sm:w-9 place-items-center rounded-full border bg-white/95 shadow-sm transition ${wished ? 'border-red-200 text-red-500' : 'border-slate-200 text-slate-500 hover:text-red-500'}`}
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-red-500' : ''}`} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 border-t border-slate-100 p-3 sm:gap-2 sm:p-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium uppercase tracking-wide">{p.brand ?? p.categories?.name ?? ''}</span>
          {rating && rating.review_count > 0 && (
            <span className="flex items-center gap-1"><Stars value={rating.avg_rating} size={12} /> ({rating.review_count})</span>
          )}
        </div>
        <Link to={`/product/${p.slug}`} className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 sm:text-base hover:text-brand-700">{p.name}</Link>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="font-display text-base font-bold text-navy-900 sm:text-lg">{rwf(price)}</span>
          {old && <span className="text-xs text-slate-400 line-through">{rwf(old)}</span>}
        </div>
        {flash && endsAt && <div><Countdown endsAt={endsAt} compact /></div>}
        {settings.enable_compare && (
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-500 hover:text-brand-700">
            <input type="checkbox" checked={compared} onChange={() => toggleCompare(p)} className="h-4 w-4 accent-brand-600" />
            <GitCompareArrows className="h-3.5 w-3.5" /> {tr('Compare')}
          </label>
        )}
        <div className="flex gap-2">
          <button disabled={p.stock < 1} onClick={() => addToCart(p)} className="btn-dark flex-1 !gap-1.5 !rounded-xl !px-2 !py-2.5 !text-xs sm:!px-3 sm:!text-sm group-hover:bg-brand-600">
            <ShoppingCart className="h-4 w-4" /> {p.stock < 1 ? 'Sold out' : <><span className="sm:hidden">{tr('Add')}</span><span className="hidden sm:inline">{tr('Add to cart')}</span></>}
          </button>
          <a
            href={waLink(settings.whatsapp, `Hello Loyal Tech, is the ${p.name} (${rwf(price)}) available?\n${productUrl(p.slug)}${p.images[0] ? `\n📷 ${p.images[0]}` : ''}`)}
            target="_blank" rel="noreferrer" aria-label={tr('Ask on WhatsApp')}
            className="grid w-10 shrink-0 place-items-center rounded-xl bg-[#25D366]/10 sm:w-11 text-[#128C7E] transition hover:bg-[#25D366] hover:text-white"
          >
            <MessageCircle className="h-5 w-5" />
          </a>
        </div>
      </div>
    </div>
  )
}

export function ProductSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-3 p-4"><div className="h-3 w-1/3 rounded bg-slate-100" /><div className="h-4 w-4/5 rounded bg-slate-100" /><div className="h-5 w-1/2 rounded bg-slate-100" /><div className="h-10 rounded-xl bg-slate-100" /></div>
    </div>
  )
}

export function PageHeader({ eyebrow, title, text, art = 'laptop' }: { eyebrow: string; title: string; text?: string; art?: 'laptop' | 'monitor' | 'keyboard' | 'none' }) {
  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      <div className="hero-grid absolute inset-0" />
      <div className="absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-600/30 blur-[100px]" />
      <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-cyan-400/15 blur-[90px]" />
      <div className="container-x relative grid items-center gap-8 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-400">{eyebrow}</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">{title}</h1>
          {text && <p className="mt-5 max-w-xl text-base text-slate-300 sm:text-lg">{text}</p>}
        </Reveal>
        {art !== 'none' && (
          <Reveal from="right" delay={150} className="relative hidden h-56 lg:block">
            {art === 'laptop' && <><LaptopArt className="float-slow absolute right-6 top-0 w-[78%] drop-shadow-[0_30px_40px_rgba(29,92,240,.35)]" /><MouseArt className="float-mid absolute bottom-0 right-0 w-14" /></>}
            {art === 'monitor' && <><MonitorArt className="float-slow absolute right-10 top-0 w-[70%] drop-shadow-[0_30px_40px_rgba(29,92,240,.35)]" /><KeyboardArt className="float-mid absolute bottom-0 right-0 w-[52%]" /></>}
            {art === 'keyboard' && <><KeyboardArt className="float-slow absolute right-0 top-10 w-[88%] -rotate-6 drop-shadow-[0_30px_40px_rgba(29,92,240,.35)]" /><MouseArt className="float-mid absolute bottom-0 right-6 w-16 rotate-12" /></>}
          </Reveal>
        )}
      </div>
    </section>
  )
}

export function Empty({ icon: Icon, title, text, action }: { icon: typeof Laptop; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-14 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon className="h-8 w-8" /></span>
      <h2 className="mt-5 text-xl font-bold">{title}</h2>
      <p className="mt-2 text-slate-500">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Instagram({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  )
}
