import { Link } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, MessageCircle, ShoppingBag, Truck } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { waLink } from '../lib/format'
import { asset } from './ui'
import { Reveal, useViewProgress } from './Motion'

const photo = (n: string) => asset(`photos/${n}.webp`)

type Pic = { src: string; alt: string; to: string; label: string }
const PICS: Record<string, Pic> = {
  'rog-strix': { src: 'rog-strix', alt: 'ASUS ROG Strix gaming laptop', to: '/shop?brand=Asus', label: 'ROG Strix' },
  'rog-duo': { src: 'rog-duo', alt: 'ASUS ROG gaming laptop, front and back', to: '/shop?brand=Asus', label: 'ASUS ROG' },
  'rog-geo': { src: 'rog-geo', alt: 'ASUS ROG gaming laptop', to: '/shop?brand=Asus', label: 'ASUS ROG' },
  'razer-blade': { src: 'razer-blade', alt: 'Razer gaming laptop with OLED screen', to: '/shop?category=laptops', label: 'Razer Blade' },
  'macbook-colors': { src: 'macbook-colors', alt: 'MacBook Air in several colours', to: '/shop?brand=Apple', label: 'MacBook Air' },
  'macbook-grey': { src: 'macbook-grey', alt: 'MacBook Pro in space grey', to: '/shop?brand=Apple', label: 'MacBook Pro' },
  'macbook-air': { src: 'macbook-air', alt: 'MacBook Air', to: '/shop?brand=Apple', label: 'MacBook Air' },
  'macbook-pro': { src: 'macbook-pro', alt: 'MacBook Pro open on a desk', to: '/shop?brand=Apple', label: 'MacBook Pro' },
  'macbook-glow': { src: 'macbook-glow', alt: 'MacBook Pro under purple light', to: '/shop?brand=Apple', label: 'MacBook Pro' },
  'hp-spectre': { src: 'hp-spectre', alt: 'HP Spectre premium laptop', to: '/shop?brand=HP', label: 'HP Spectre' },
  'hp-silver': { src: 'hp-silver', alt: 'HP laptop in silver', to: '/shop?brand=HP', label: 'HP Pavilion' },
  'gaming-pc': { src: 'gaming-pc', alt: 'White liquid-cooled gaming desktop', to: '/shop?category=desktops', label: 'Gaming PC' },
  'gaming-setup': { src: 'gaming-setup', alt: 'Gaming setup with two curved monitors', to: '/shop?category=desktops', label: 'Gaming setup' },
}
const ALL = Object.values(PICS)

/* ── 1. Two rows of photos sliding in opposite directions ─────────────────── */
export function PhotoMarquee() {
  const tr = useT()
  const rowA = ALL.slice(0, 7)
  const rowB = ALL.slice(6)
  const Row = ({ items, reverse }: { items: Pic[]; reverse?: boolean }) => (
    <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
      <div className={`marquee-photos flex shrink-0 gap-3 pr-3 sm:gap-5 sm:pr-5 ${reverse ? 'reverse' : ''}`}>
        {[...items, ...items].map((p, i) => (
          <Link key={i} to={p.to} className="group relative h-36 w-52 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm sm:h-52 sm:w-72 sm:rounded-3xl">
            <img src={photo(p.src)} alt={i < items.length ? p.alt : ''} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
          </Link>
        ))}
      </div>
    </div>
  )
  return (
    <section className="overflow-hidden py-14 sm:py-20">
      <Reveal className="container-x mb-8 text-center sm:mb-10">
        <p className="eyebrow justify-center">{tr('Every brand, every budget')}</p>
        <h2 className="mt-3 text-3xl font-bold text-navy-900 sm:text-5xl">{tr('Laptops, MacBooks & gaming gear.')}</h2>
      </Reveal>
      <div className="space-y-3 sm:space-y-5">
        <Row items={rowA} />
        <Row items={rowB} reverse />
      </div>
    </section>
  )
}

/* ── 2. Big photo cards that stack on top of each other while scrolling ──── */
const SPOTS = [
  { eyebrow: 'Gaming', title: 'Gaming laptops that dare.', d: 'Fast screens, RGB keyboards and powerful graphics cards from ASUS ROG, Razer, MSI and more.', pics: ['rog-strix', 'razer-blade', 'rog-duo'], to: '/shop?category=laptops', bg: 'bg-[radial-gradient(ellipse_at_80%_20%,#5b21b6_0%,#0a0a1a_60%)]' },
  { eyebrow: 'Apple', title: 'MacBooks in every colour.', d: 'MacBook Air and MacBook Pro — new and refurbished, checked by our technicians and ready for work or study.', pics: ['macbook-colors', 'macbook-grey', 'macbook-air'], to: '/shop?brand=Apple', bg: 'bg-[radial-gradient(ellipse_at_80%_20%,#334155_0%,#0b1220_65%)]' },
  { eyebrow: 'Business & premium', title: 'Slim, light and built for work.', d: 'HP Spectre, Pavilion and other premium ultrabooks for offices, students and travel.', pics: ['hp-spectre', 'macbook-pro', 'hp-silver'], to: '/shop?brand=HP', bg: 'bg-[radial-gradient(ellipse_at_80%_20%,#1d5cf0_0%,#0a1630_65%)]' },
  { eyebrow: 'Desktops', title: 'Custom gaming PCs & full setups.', d: 'Liquid-cooled towers, curved monitors and everything around them — set up and tested by our technicians.', pics: ['gaming-pc', 'gaming-setup', 'macbook-glow'], to: '/shop?category=desktops', bg: 'bg-[radial-gradient(ellipse_at_80%_20%,#0e7490_0%,#06121f_65%)]' },
]

export function Spotlights() {
  const tr = useT()
  return (
    <section className="container-x pb-10 pt-6 sm:pb-16">
      <Reveal className="mb-8 max-w-2xl sm:mb-10">
        <p className="eyebrow">{tr('Find your machine')}</p>
        <h2 className="mt-3 text-3xl font-bold text-navy-900 sm:text-5xl">{tr('Made for the way you work and play.')}</h2>
      </Reveal>
      <div className="space-y-6">
        {SPOTS.map((s, i) => {
          const [a, b, c] = s.pics.map((k) => PICS[k])
          return (
            <div key={s.title} className="sticky" style={{ top: `calc(var(--hdr) + 12px + ${i * 14}px)` }}>
              <div className={`relative grid overflow-hidden rounded-[2rem] text-white shadow-[0_-20px_50px_-20px_rgba(10,22,48,.5)] lg:h-[34rem] lg:grid-cols-[1fr_1.15fr] ${s.bg}`}>
                <div className="hero-grid absolute inset-0 opacity-60" />
                {/* Photos */}
                <div className="relative order-1 h-60 p-4 sm:h-80 lg:order-2 lg:h-auto lg:p-8">
                  <Link to={a.to} className="group absolute inset-4 overflow-hidden rounded-3xl bg-white/5 lg:inset-y-8 lg:left-8 lg:right-24">
                    <img src={photo(a.src)} alt={a.alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  </Link>
                  <Link to={b.to} className="group absolute bottom-6 right-6 hidden h-44 w-36 overflow-hidden rounded-2xl border-4 border-white/10 shadow-2xl sm:block lg:bottom-14 lg:right-6 lg:h-56 lg:w-44">
                    <img src={photo(b.src)} alt={b.alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  </Link>
                  <Link to={c.to} className="group absolute right-14 top-6 hidden h-28 w-36 overflow-hidden rounded-2xl border-4 border-white/10 bg-white shadow-2xl lg:right-3 lg:top-14 lg:block">
                    <img src={photo(c.src)} alt={c.alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                  </Link>
                </div>
                {/* Text */}
                <div className="relative order-2 flex flex-col justify-center px-6 pb-8 pt-2 sm:px-10 lg:order-1 lg:py-12">
                  <p className="text-xs font-bold uppercase tracking-[.22em] text-cyan-300">{String(i + 1).padStart(2, '0')} · {tr(s.eyebrow)}</p>
                  <h3 className="mt-3 text-3xl font-bold leading-tight sm:text-5xl">{tr(s.title)}</h3>
                  <p className="mt-4 max-w-md text-slate-300 sm:text-lg">{tr(s.d)}</p>
                  <Link to={s.to} className="btn mt-7 w-fit bg-white text-navy-900 hover:bg-brand-50">{tr('Shop now')} <ArrowRight className="h-4 w-4" /></Link>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/* ── 3. Bento photo gallery ─────────────────────────────────────────────── */
const BENTO: { k: string; cls: string }[] = [
  { k: 'macbook-colors', cls: 'row-span-2' },
  { k: 'gaming-setup', cls: 'col-span-2' },
  { k: 'rog-geo', cls: '' },
  { k: 'hp-spectre', cls: '' },
  { k: 'razer-blade', cls: 'row-span-2' },
  { k: 'gaming-pc', cls: '' },
  { k: 'macbook-glow', cls: 'col-span-2' },
  { k: 'rog-duo', cls: '' },
  { k: 'macbook-pro', cls: '' },
]

export function Gallery() {
  const tr = useT()
  return (
    <section className="container-x py-14 sm:py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{tr('Gallery')}</p>
          <h2 className="mt-3 text-3xl font-bold text-navy-900 sm:text-5xl">{tr('Pick a picture, find your laptop.')}</h2>
        </div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-all hover:gap-2">{tr('All products')} <ArrowRight className="h-4 w-4" /></Link>
      </Reveal>
      <div className="mt-8 grid grid-flow-dense auto-rows-[150px] grid-cols-2 gap-3 sm:mt-10 sm:auto-rows-[210px] sm:gap-4 md:grid-cols-4">
        {BENTO.map(({ k, cls }, i) => {
          const p = PICS[k]
          return (
            <Reveal key={k} delay={(i % 4) * 80} from="zoom" className={cls}>
              <Link to={p.to} className="group relative block h-full overflow-hidden rounded-3xl bg-white">
                <img src={photo(p.src)} alt={p.alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/0 to-transparent opacity-80 transition group-hover:opacity-100" />
                <p className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-sm font-semibold text-white sm:bottom-4">
                  <span className="truncate">{p.label}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </p>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}

/* ── 4. Full-width gaming banner with parallax ──────────────────────────── */
export function GamingBanner() {
  const tr = useT()
  const { settings } = useStore()
  const [ref, p] = useViewProgress<HTMLDivElement>()
  return (
    <section className="container-x py-8">
      <div ref={ref} className="relative isolate flex min-h-[30rem] items-end overflow-hidden rounded-[2.5rem] bg-navy-950 text-white sm:min-h-[36rem] sm:items-center">
        <img src={photo('gaming-setup')} alt="" aria-hidden="true" loading="lazy" className="absolute inset-x-0 -top-[15%] -z-10 h-[130%] w-full object-cover" style={{ transform: `translate3d(0, ${(p - 0.5) * -90}px, 0)` }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950 via-navy-950/60 to-transparent sm:bg-gradient-to-r sm:from-navy-950/95 sm:via-navy-950/60" />
        <div className="max-w-xl p-7 sm:p-14">
          <Reveal><p className="text-xs font-bold uppercase tracking-[.22em] text-fuchsia-300">{tr('Gaming setups')}</p></Reveal>
          <Reveal delay={100}><h2 className="mt-3 text-4xl font-bold leading-tight sm:text-6xl">{tr('Level up your game.')}</h2></Reveal>
          <Reveal delay={200}><p className="mt-4 text-slate-200 sm:text-lg">{tr("Gaming laptops, desktops, curved monitors and accessories — tell us your budget and we'll put the perfect setup together.")}</p></Reveal>
          <Reveal delay={300} className="mt-8 flex flex-wrap gap-3">
            <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I want a gaming setup. My budget is: ')} target="_blank" rel="noreferrer" className="btn-whatsapp !px-7 !py-3.5"><MessageCircle className="h-5 w-5" /> {tr('Plan my setup')}</a>
            <Link to="/shop?category=desktops" className="btn-ghost !px-7 !py-3.5">{tr('Shop now')}</Link>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* ── 5. How ordering works ──────────────────────────────────────────────── */
export function HowToOrder() {
  const tr = useT()
  const steps = [
    { i: ShoppingBag, t: 'Pick your device', d: 'Browse the shop, or send us a photo of the model you want.' },
    { i: ClipboardCheck, t: 'Check out — no card needed', d: 'Place your order online. We confirm the price and stock straight away.' },
    { i: Truck, t: 'Confirm on WhatsApp & receive', d: 'Your order comes to us on WhatsApp and we deliver across Kigali.' },
  ]
  return (
    <section className="container-x py-14 sm:py-20">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow justify-center">{tr('How it works')}</p>
        <h2 className="mt-3 text-3xl font-bold text-navy-900 sm:text-5xl">{tr('Order in three easy steps.')}</h2>
      </Reveal>
      <div className="relative mt-10 grid gap-5 md:grid-cols-3">
        <div className="absolute left-[16%] right-[16%] top-10 hidden h-px bg-gradient-to-r from-transparent via-brand-300 to-transparent md:block" />
        {steps.map(({ i: I, t, d }, n) => (
          <Reveal key={t} delay={n * 120}>
            <div className="card relative h-full p-7 text-center">
              <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30">
                <I className="h-7 w-7" />
                <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-navy-900 text-xs font-bold">{n + 1}</span>
              </span>
              <h3 className="mt-5 text-lg font-bold text-navy-900">{tr(t)}</h3>
              <p className="mt-2 text-slate-600">{tr(d)}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
