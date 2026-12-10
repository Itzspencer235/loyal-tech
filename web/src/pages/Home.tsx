import { useT } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Cpu, HardDrive, MessageCircle, RefreshCw, ShieldCheck, Truck, Wrench, Zap } from 'lucide-react'
import { supabase, PRODUCT_SELECT, type Product } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useRatings, useTitle } from '../lib/hooks'
import { waLink } from '../lib/format'
import { ProductCard, ProductSkeleton, asset } from '../components/ui'
import { DeviceFor, KeyboardArt, LaptopArt, MonitorArt, MouseArt, RouterArt, SsdArt, TowerArt } from '../components/Devices'
import { Reveal, ease, useScrollY, useSectionProgress } from '../components/Motion'
import { Gallery, GamingBanner, HowToOrder, PhotoMarquee, Spotlights } from '../components/HomeSections'

const BRANDS = ['HP', 'Lenovo', 'Dell', 'Apple', 'Acer', 'Samsung', 'Asus', 'Toshiba', 'Sony', 'Fujitsu', 'Microsoft', 'MSI']

function Hero() {
  const tr = useT()
  const y = useScrollY()
  const par = (k: number) => ({ transform: `translate3d(0, ${y * k}px, 0)` })
  return (
    <section className="relative overflow-hidden bg-[#f7faff]">
      {/* Soft light background with swooshes taken from the logo ring */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_75%_40%,#dbe8ff_0%,rgba(219,232,255,0)_70%),radial-gradient(ellipse_50%_50%_at_10%_90%,#e0f7ff_0%,rgba(224,247,255,0)_70%)]" />
      <svg className="pointer-events-none absolute -right-40 top-6 h-[44rem] w-[64rem] max-w-none opacity-90" viewBox="0 0 1000 700" fill="none" aria-hidden="true" style={par(0.08)}>
        <defs>
          <linearGradient id="hs1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1d5cf0" stopOpacity="0" /><stop offset=".45" stopColor="#1d5cf0" stopOpacity=".55" /><stop offset="1" stopColor="#94a3b8" stopOpacity=".5" /></linearGradient>
          <linearGradient id="hs2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset=".6" stopColor="#22d3ee" stopOpacity=".45" /><stop offset="1" stopColor="#1d5cf0" stopOpacity="0" /></linearGradient>
        </defs>
        <ellipse cx="520" cy="360" rx="440" ry="210" transform="rotate(-14 520 360)" stroke="url(#hs1)" strokeWidth="14" strokeLinecap="round" strokeDasharray="1700 1200" />
        <ellipse cx="540" cy="370" rx="500" ry="260" transform="rotate(-14 540 370)" stroke="url(#hs2)" strokeWidth="3" />
        <g stroke="#1d5cf0" strokeOpacity=".35" strokeWidth="2">
          <path d="M120 600 H260 L300 560 H420" /><circle cx="426" cy="560" r="6" fill="#fff" />
          <path d="M860 120 H760 L730 150 H640" /><circle cx="634" cy="150" r="6" fill="#fff" />
        </g>
      </svg>
      <div className="container-x relative grid min-h-[calc(100svh-150px)] items-center gap-10 py-14 lg:grid-cols-[1fr_1.1fr] lg:py-10">
        <div style={par(-0.08)}>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-4 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
              <BadgeCheck className="h-4 w-4" /> {tr('Rwanda computer solutions · Kigali')}
            </span>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.04] text-navy-900 sm:text-6xl xl:text-[4.2rem]">
              {tr('Your trusted')}
              <span className="block bg-gradient-to-r from-brand-600 to-cyan-500 bg-clip-text text-transparent">{tr('computer shop')}</span>
              {tr('in Kigali.')}
            </h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
              {tr('Laptops, desktops, monitors, keyboards, storage and networking from every major brand — genuine, tested and ready, with expert repairs when you need them.')}
            </p>
          </Reveal>
          <Reveal delay={300} className="mt-9 flex flex-wrap gap-3">
            <Link to="/shop" className="btn-primary !px-8 !py-4 text-base">{tr('Shop now')} <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/request" className="btn-outline !px-8 !py-4 text-base">{tr('Request a product')}</Link>
          </Reveal>
          <Reveal delay={400} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-slate-600">
            {[{ i: ShieldCheck, t: 'Genuine products' }, { i: Truck, t: 'Kigali delivery' }, { i: Wrench, t: 'Expert repairs' }].map(({ i: I, t }) => (
              <span key={t} className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-white text-brand-600 shadow-sm"><I className="h-4 w-4" /></span>{tr(t)}</span>
            ))}
          </Reveal>
        </div>

        <Reveal from="zoom" delay={150} className="relative mx-auto w-full max-w-[680px]">
          <div style={par(0.04)}>
            <img src={asset('banner.webp')} alt="Loyal Tech — any brand of computer available here: HP, Apple, Acer, Samsung, Lenovo, Toshiba, Dell" className="float-slow relative w-full drop-shadow-[0_24px_40px_rgba(29,92,240,.18)]" />
          </div>
          <div className="float-mid absolute -left-6 top-[2%] hidden rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-xl shadow-brand-600/10 backdrop-blur sm:block" style={par(-0.12)}>
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><span className="h-2 w-2 rounded-full bg-green-500" /> {tr('In stock & tested')}</p>
          </div>

        </Reveal>
      </div>

      {/* Brand strip */}
      <div className="relative border-y border-slate-200/80 bg-white/70 py-5 backdrop-blur">
        <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="marquee flex shrink-0 gap-14 pr-14">
            {[...BRANDS, ...BRANDS].map((b, i) => (
              <span key={i} className="font-display text-2xl font-bold tracking-tight text-slate-300 transition hover:text-navy-900">{b}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Categories() {
  const tr = useT()
  const { categories } = useStore()
  const big = categories.slice(0, 2)
  const rest = categories.slice(2)
  return (
    <section className="container-x py-14 sm:py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{tr('Browse the store')}</p>
          <h2 className="mt-3 text-4xl font-bold text-navy-900 sm:text-5xl">{tr('Shop by category')}</h2>
        </div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:gap-2 transition-all">{tr('All products')} <ArrowRight className="h-4 w-4" /></Link>
      </Reveal>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {big.map((c, i) => (
          <Reveal key={c.id} delay={i * 120}>
            <Link to={`/shop?category=${c.slug}`} className={`group relative flex h-72 overflow-hidden rounded-[2rem] p-8 transition duration-500 hover:-translate-y-1 ${i === 0 ? 'bg-navy-900 text-white' : 'bg-gradient-to-br from-brand-600 to-brand-700 text-white'}`}>
              <div className="hero-grid absolute inset-0 opacity-50" />
              <div className="relative z-10 flex flex-col justify-between">
                <div><p className="text-sm font-medium text-white/60">{i === 0 ? tr('Work, study & gaming') : tr('Complete your desk')}</p><h3 className="mt-2 text-3xl font-bold">{tr(c.name)}</h3></div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition group-hover:bg-white group-hover:text-navy-900">{tr('Shop now')} <ArrowRight className="h-4 w-4" /></span>
              </div>
              <div className="absolute -right-6 bottom-2 w-[62%] transition duration-700 group-hover:-translate-y-2 group-hover:scale-105">
                <DeviceFor slug={c.slug} className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,.45)]" />
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {rest.map((c, i) => (
          <Reveal key={c.id} delay={i * 80}>
            <Link to={`/shop?category=${c.slug}`} className="group card flex h-56 flex-col justify-between overflow-hidden p-5 transition duration-500 hover:-translate-y-1 hover:border-brand-300">
              <div className="grid flex-1 place-items-center">
                <DeviceFor slug={c.slug} className="h-28 w-auto max-w-full transition duration-700 group-hover:scale-110" />
              </div>
              <p className="flex items-center justify-between font-display font-semibold text-navy-900">{tr(c.name)}<ArrowRight className="h-4 w-4 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function ProductRow({ eyebrow, title, items, ratings }: { eyebrow: string; title: string; items: Product[] | null; ratings: ReturnType<typeof useRatings> }) {
  const tr = useT()
  if (items && items.length === 0) return null
  return (
    <section className="container-x py-10">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-3 text-4xl font-bold text-navy-900 sm:text-5xl">{title}</h2></div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-all hover:gap-2">{tr('View all')} <ArrowRight className="h-4 w-4" /></Link>
      </Reveal>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {items === null ? Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />) : items.map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 90}><ProductCard p={p} rating={ratings[p.id]} /></Reveal>
        ))}
      </div>
    </section>
  )
}

const STEPS = [
  { icon: Cpu, t: 'Start with the screen', d: 'A laptop or a desktop monitor sized for your work — from student budgets to business machines.' },
  { icon: Zap, t: 'Add a proper keyboard', d: 'Type faster and more comfortably with full-size and wireless keyboards.' },
  { icon: Wrench, t: 'Complete it with a mouse', d: 'Wireless, ergonomic or gaming — every desk needs a good one.' },
  { icon: HardDrive, t: 'Upgrade & connect', d: 'SSD upgrades, 4G routers and storage — set up and tested by our technicians.' },
]

function SetupBuilder() {
  const tr = useT()
  const [ref, p] = useSectionProgress<HTMLDivElement>()
  // Everything is in place by 72% of the scroll; the rest holds the finished desk on screen.
  const m = ease(p, 0.0, 0.18), k = ease(p, 0.18, 0.36), ms = ease(p, 0.36, 0.54), up = ease(p, 0.54, 0.72)
  const step = p < 0.18 ? 0 : p < 0.36 ? 1 : p < 0.54 ? 2 : 3
  const bar = Math.min(1, p / 0.72)
  const cur = STEPS[step]
  return (
    <section ref={ref} className="relative h-[200vh] bg-navy-950 text-white">
      <div className="sticky flex items-center overflow-hidden py-5" style={{ top: 'var(--hdr)', height: 'calc(100svh - var(--hdr))' }}>
        <div className="hero-grid absolute inset-0" />
        <div className="absolute left-1/2 top-1/2 h-[40rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600/20 blur-[140px]" />
        <div className="container-x relative flex flex-col gap-5 lg:grid lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-8">
          <div className="order-2 lg:order-1">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-400">{tr('Build your setup')}</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight sm:text-5xl lg:mt-4">{tr('Everything for your desk, in one shop.')}</h2>
            {/* Phones: compact icon row + the current step */}
            <div className="mt-4 lg:hidden">
              <div className="flex gap-2">
                {STEPS.map(({ icon: I, t }, i) => (
                  <span key={t} className={`grid h-10 w-10 place-items-center rounded-xl transition duration-300 ${i <= step ? 'bg-brand-600 text-white' : 'bg-white/10 text-slate-400'} ${i === step ? 'ring-2 ring-cyan-300/70' : ''}`}><I className="h-5 w-5" /></span>
                ))}
              </div>
              <div className="mt-3 min-h-[4.5rem] rounded-2xl border border-brand-500/50 bg-white/[.07] p-3.5">
                <p className="font-display font-semibold">{tr(cur.t)}</p>
                <p className="mt-1 text-sm text-slate-300">{tr(cur.d)}</p>
              </div>
            </div>
            {/* Larger screens: full list */}
            <div className="mt-8 hidden space-y-3 lg:block">
              {STEPS.map(({ icon: I, t, d }, i) => (
                <div key={t} className={`flex gap-4 rounded-2xl border p-4 transition duration-300 ${i === step ? 'border-brand-500/60 bg-white/[.07]' : 'border-transparent opacity-40'}`}>
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${i <= step ? 'bg-brand-600 text-white' : 'bg-white/10 text-slate-400'}`}><I className="h-5 w-5" /></span>
                  <div><p className="font-display font-semibold">{tr(t)}</p>{i === step && <p className="mt-1 text-sm text-slate-300">{tr(d)}</p>}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/10 lg:mt-6"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-cyan-300" style={{ width: `${bar * 100}%` }} /></div>
          </div>
          <div className="relative order-1 mx-auto aspect-[4/3] w-full max-w-[min(620px,calc((100svh-var(--hdr))*0.55))] lg:order-2 lg:max-w-[620px]">
            <div className="absolute inset-x-[10%] bottom-[6%] h-[10%] rounded-[50%] bg-brand-500/40 blur-3xl" style={{ opacity: m }} />
            <div className="absolute left-[12%] top-[2%] w-[76%]" style={{ opacity: m, transform: `translateY(${(1 - m) * 80}px) scale(${0.85 + m * 0.15})` }}>
              <MonitorArt className="w-full drop-shadow-[0_40px_60px_rgba(29,92,240,.5)]" />
            </div>
            <div className="absolute bottom-[4%] left-[14%] w-[58%]" style={{ opacity: k, transform: `translateX(${(1 - k) * -140}px)` }}>
              <KeyboardArt className="w-full drop-shadow-[0_20px_30px_rgba(0,0,0,.5)]" />
            </div>
            <div className="absolute bottom-[5%] right-[12%] w-[11%]" style={{ opacity: ms, transform: `translateX(${(1 - ms) * 140}px) rotate(${(1 - ms) * 30}deg)` }}>
              <MouseArt className="w-full" />
            </div>
            <div className="absolute left-0 top-[30%] w-[22%]" style={{ opacity: up, transform: `translateY(${(1 - up) * 60}px)` }}>
              <SsdArt className="w-full drop-shadow-2xl" />
            </div>
            <div className="absolute right-0 top-[26%] w-[24%]" style={{ opacity: up, transform: `translateY(${(1 - up) * -60}px)` }}>
              <RouterArt className="w-full drop-shadow-2xl" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Services() {
  const tr = useT()
  return (
    <section className="container-x grid gap-5 py-14 sm:py-20 lg:grid-cols-2">
      <Reveal from="left">
        <div className="group relative h-full overflow-hidden rounded-[2rem] bg-navy-900 p-8 text-white sm:p-10">
          <div className="hero-grid absolute inset-0" />
          <TowerArt className="absolute -bottom-10 -right-4 w-40 opacity-90 transition duration-700 group-hover:-translate-y-3 sm:w-48" />
          <div className="relative max-w-[19rem] pb-24 sm:pb-0">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600"><Wrench className="h-6 w-6" /></span>
            <h3 className="mt-6 text-3xl font-bold">{tr('Computer repair services')}</h3>
            <p className="mt-3 text-slate-300">{tr("Slow laptop? Broken screen? Won't charge? Our technicians diagnose and fix every brand — hardware, software and upgrades.")}</p>
            <Link to="/services" className="btn-primary mt-8">{tr('Book a repair')} <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </Reveal>
      <Reveal from="right">
        <div className="group relative h-full overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-brand-700 to-navy-800 p-8 text-white sm:p-10">
          <LaptopArt className="absolute -bottom-10 -right-12 w-52 opacity-90 transition duration-700 group-hover:-translate-y-3 sm:w-64" />
          <div className="relative max-w-[19rem] pb-24 sm:pb-0">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 backdrop-blur"><RefreshCw className="h-6 w-6" /></span>
            <h3 className="mt-6 text-3xl font-bold">{tr('Upgrade your laptop today')}</h3>
            <p className="mt-3 text-brand-100">{tr('Trade in your old laptop and pay only the difference for a newer, faster one through our exchange programme.')}</p>
            <Link to="/services#exchange" className="btn mt-8 bg-white text-brand-700 hover:bg-brand-50">{tr('How exchange works')} <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function WhyUs() {
  const tr = useT()
  const items = [
    { i: ShieldCheck, t: 'Genuine & tested', d: 'Every device is checked by our technicians before it leaves the shop.' },
    { i: BadgeCheck, t: 'Honest condition', d: 'New, refurbished or used — clearly labelled, with no surprises.' },
    { i: Truck, t: 'Delivery in Kigali', d: 'Order online or on WhatsApp and we bring it to you.' },
    { i: Wrench, t: 'Support after sale', d: 'Repairs, upgrades and advice whenever you need them.' },
  ]
  return (
    <section className="container-x py-20">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow justify-center">{tr('Why Loyal Tech')}</p>
        <h2 className="mt-3 text-4xl font-bold text-navy-900 sm:text-5xl">{tr('Technology you can trust.')}</h2>
      </Reveal>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ i: I, t, d }, n) => (
          <Reveal key={t} delay={n * 100}>
            <div className="card h-full p-7 transition duration-500 hover:-translate-y-1">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30"><I className="h-7 w-7" /></span>
              <h3 className="mt-6 text-lg font-bold text-navy-900">{tr(t)}</h3>
              <p className="mt-2 text-slate-600">{tr(d)}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Cta() {
  const tr = useT()
  const { settings } = useStore()
  return (
    <section className="container-x pb-6 pt-10">
      <Reveal from="zoom">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-navy-950 px-6 py-16 text-white sm:px-16">
          <div className="hero-grid absolute inset-0" />
          <div className="absolute left-1/2 top-0 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-brand-600/35 blur-[100px]" />
          <KeyboardArt className="absolute -bottom-6 -left-10 hidden w-72 -rotate-12 opacity-70 lg:block" />
          <MouseArt className="float-mid absolute bottom-8 right-14 hidden w-16 rotate-12 opacity-80 lg:block" />
          <div className="relative mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-bold sm:text-5xl">{tr("Can't find what you need?")}</h2>
            <p className="mt-4 text-lg text-slate-300">{tr("Tell us the model and your budget — we'll send photos and prices straight to your WhatsApp.")}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I am looking for: ')} target="_blank" rel="noreferrer" className="btn-whatsapp !px-8 !py-4 text-base"><MessageCircle className="h-5 w-5" /> {tr('Send a request')}</a>
              <Link to="/contact" className="btn-ghost !px-8 !py-4 text-base">{tr('Contact us')}</Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export default function Home() {
  const tr = useT()
  useTitle('')
  const ratings = useRatings()
  const [featured, setFeatured] = useState<Product[] | null>(null)
  const [latest, setLatest] = useState<Product[] | null>(null)

  useEffect(() => {
    supabase.from('products').select(PRODUCT_SELECT).eq('featured', true).order('created_at', { ascending: false }).limit(4)
      .then(({ data }) => setFeatured((data as Product[]) ?? []))
    supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => setLatest((data as Product[]) ?? []))
  }, [])

  return (
    <>
      <Hero />
      <PhotoMarquee />
      <Categories />
      <Spotlights />
      <ProductRow eyebrow={tr('Hand-picked')} title={tr('Featured products')} items={featured} ratings={ratings} />
      <SetupBuilder />
      <Services />
      <Gallery />
      <ProductRow eyebrow={tr('Just in')} title={tr('New arrivals')} items={latest} ratings={ratings} />
      <GamingBanner />
      <HowToOrder />
      <WhyUs />
      <Cta />
    </>
  )
}
