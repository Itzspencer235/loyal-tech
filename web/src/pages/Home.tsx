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

const BRANDS = ['HP', 'Lenovo', 'Dell', 'Apple', 'Acer', 'Samsung', 'Asus', 'Toshiba', 'Sony', 'Fujitsu', 'Microsoft', 'MSI']

function Hero() {
  const { settings } = useStore()
  const y = useScrollY()
  const par = (k: number) => ({ transform: `translate3d(0, ${y * k}px, 0)` })
  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      <div className="hero-grid absolute inset-0" />
      <div className="absolute -left-40 top-0 h-[36rem] w-[36rem] rounded-full bg-brand-600/30 blur-[120px]" />
      <div className="absolute right-0 top-40 h-[28rem] w-[28rem] rounded-full bg-cyan-400/15 blur-[120px]" />
      <div className="container-x relative grid min-h-[calc(100svh-120px)] items-center gap-10 py-14 lg:grid-cols-[1fr_1.15fr] lg:py-10">
        <div style={par(-0.12)}>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-brand-100 backdrop-blur">
              <BadgeCheck className="h-4 w-4 text-brand-400" /> Rwanda computer solutions · Kigali
            </span>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.02] sm:text-6xl xl:text-7xl">
              Any brand of computer.
              <span className="glow-text block">Available here.</span>
            </h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-300">
              Laptops, desktops, monitors, keyboards, storage and networking from every major brand — genuine, tested and ready, with expert repairs when you need them.
            </p>
          </Reveal>
          <Reveal delay={300} className="mt-9 flex flex-wrap gap-3">
            <Link to="/shop" className="btn-primary !px-8 !py-4 text-base">Shop now <ArrowRight className="h-4 w-4" /></Link>
            <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I am looking for a computer.')} target="_blank" rel="noreferrer" className="btn-ghost !px-8 !py-4 text-base">
              <MessageCircle className="h-5 w-5 text-[#25D366]" /> Chat on WhatsApp
            </a>
          </Reveal>
          <Reveal delay={400} className="mt-10 grid max-w-lg grid-cols-3 gap-3">
            {[{ i: ShieldCheck, t: 'Genuine' }, { i: Truck, t: 'Kigali delivery' }, { i: Wrench, t: 'Expert repairs' }].map(({ i: I, t }) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/[.04] p-3 text-center backdrop-blur">
                <I className="mx-auto h-5 w-5 text-brand-400" />
                <p className="mt-1.5 text-xs font-semibold text-slate-200 sm:text-sm">{t}</p>
              </div>
            ))}
          </Reveal>
        </div>

        {/* Desk scene */}
        <Reveal from="zoom" delay={150} className="relative mx-auto aspect-[5/4] w-full max-w-[640px]">
          <div className="absolute inset-x-[6%] bottom-[8%] h-[12%] rounded-[50%] bg-brand-500/30 blur-3xl" />
          <div className="absolute left-[16%] top-[2%] w-[72%]" style={par(0.05)}>
            <MonitorArt className="float-slow w-full drop-shadow-[0_40px_60px_rgba(29,92,240,.45)]" />
          </div>
          <div className="absolute right-[0%] top-[14%] w-[22%]" style={par(0.09)}>
            <TowerArt className="w-full drop-shadow-[0_30px_40px_rgba(34,211,238,.3)]" />
          </div>
          <div className="absolute bottom-[10%] left-[0%] w-[48%]" style={par(-0.06)}>
            <LaptopArt className="float-mid w-full drop-shadow-[0_30px_40px_rgba(0,0,0,.5)]" />
          </div>
          <div className="absolute bottom-[3%] left-[34%] w-[50%]" style={par(-0.1)}>
            <KeyboardArt className="w-full drop-shadow-[0_20px_30px_rgba(0,0,0,.5)]" />
          </div>
          <div className="absolute bottom-[4%] right-[4%] w-[10%]" style={par(-0.14)}>
            <MouseArt className="w-full" />
          </div>
          <div className="float-mid absolute left-[2%] top-[18%] rounded-2xl border border-white/10 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur-md" style={par(-0.18)}>
            <p className="text-[11px] font-medium text-slate-300">All major brands</p>
            <p className="font-display text-sm font-bold">HP · Lenovo · Dell · Apple</p>
          </div>
          <div className="float-slow absolute right-[18%] top-[66%] hidden rounded-2xl border border-white/10 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur-md sm:block" style={par(-0.22)}>
            <p className="flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full bg-green-400" /> In stock & tested</p>
          </div>
        </Reveal>
      </div>

      {/* Brand marquee */}
      <div className="relative border-y border-white/10 bg-white/[.03] py-5">
        <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="marquee flex shrink-0 gap-14 pr-14">
            {[...BRANDS, ...BRANDS].map((b, i) => (
              <span key={i} className="font-display text-2xl font-bold tracking-tight text-white/35 transition hover:text-white">{b}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Categories() {
  const { categories } = useStore()
  const big = categories.slice(0, 2)
  const rest = categories.slice(2)
  return (
    <section className="container-x py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Browse the store</p>
          <h2 className="mt-3 text-4xl font-bold text-navy-900 sm:text-5xl">Shop by category</h2>
        </div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:gap-2 transition-all">All products <ArrowRight className="h-4 w-4" /></Link>
      </Reveal>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {big.map((c, i) => (
          <Reveal key={c.id} delay={i * 120}>
            <Link to={`/shop?category=${c.slug}`} className={`group relative flex h-72 overflow-hidden rounded-[2rem] p-8 transition duration-500 hover:-translate-y-1 ${i === 0 ? 'bg-navy-900 text-white' : 'bg-gradient-to-br from-brand-600 to-brand-700 text-white'}`}>
              <div className="hero-grid absolute inset-0 opacity-50" />
              <div className="relative z-10 flex flex-col justify-between">
                <div><p className="text-sm font-medium text-white/60">{i === 0 ? 'Work, study & gaming' : 'Complete your desk'}</p><h3 className="mt-2 text-3xl font-bold">{c.name}</h3></div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition group-hover:bg-white group-hover:text-navy-900">Shop now <ArrowRight className="h-4 w-4" /></span>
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
              <p className="flex items-center justify-between font-display font-semibold text-navy-900">{c.name}<ArrowRight className="h-4 w-4 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function ProductRow({ eyebrow, title, items, ratings }: { eyebrow: string; title: string; items: Product[] | null; ratings: ReturnType<typeof useRatings> }) {
  return (
    <section className="container-x py-10">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-3 text-4xl font-bold text-navy-900 sm:text-5xl">{title}</h2></div>
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-all hover:gap-2">View all <ArrowRight className="h-4 w-4" /></Link>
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
  const [ref, p] = useSectionProgress<HTMLDivElement>()
  const step = Math.min(3, Math.floor(p * 4.2))
  const m = ease(p, 0.0, 0.22), k = ease(p, 0.22, 0.45), ms = ease(p, 0.45, 0.66), up = ease(p, 0.68, 0.9)
  return (
    <section ref={ref} className="relative mt-16 h-[320vh] bg-navy-950 text-white">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-24 lg:pt-36">
        <div className="hero-grid absolute inset-0" />
        <div className="absolute left-1/2 top-1/2 h-[40rem] w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600/20 blur-[140px]" />
        <div className="container-x relative grid items-center gap-8 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-400">Build your setup</p>
            <h2 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">Everything for your desk, in one shop.</h2>
            <div className="mt-8 space-y-3">
              {STEPS.map(({ icon: I, t, d }, i) => (
                <div key={t} className={`flex gap-4 rounded-2xl border p-4 transition duration-500 ${i === step ? 'border-brand-500/60 bg-white/[.07]' : 'border-transparent opacity-40'}`}>
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${i <= step ? 'bg-brand-600 text-white' : 'bg-white/10 text-slate-400'}`}><I className="h-5 w-5" /></span>
                  <div><p className="font-display font-semibold">{t}</p>{i === step && <p className="mt-1 text-sm text-slate-300">{d}</p>}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-cyan-300" style={{ width: `${p * 100}%` }} /></div>
          </div>
          <div className="relative mx-auto aspect-[4/3] w-full max-w-[620px]">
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
            <div className="absolute -left-[2%] top-[30%] w-[22%]" style={{ opacity: up, transform: `translateY(${(1 - up) * 60}px)` }}>
              <SsdArt className="w-full drop-shadow-2xl" />
            </div>
            <div className="absolute -right-[2%] top-[26%] w-[24%]" style={{ opacity: up, transform: `translateY(${(1 - up) * -60}px)` }}>
              <RouterArt className="w-full drop-shadow-2xl" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Services() {
  return (
    <section className="container-x grid gap-5 py-20 lg:grid-cols-2">
      <Reveal from="left">
        <div className="group relative h-full overflow-hidden rounded-[2rem] bg-navy-900 p-8 text-white sm:p-10">
          <div className="hero-grid absolute inset-0" />
          <TowerArt className="absolute -bottom-10 -right-4 w-40 opacity-90 transition duration-700 group-hover:-translate-y-3 sm:w-48" />
          <div className="relative max-w-[19rem] pb-24 sm:pb-0">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600"><Wrench className="h-6 w-6" /></span>
            <h3 className="mt-6 text-3xl font-bold">Computer repair services</h3>
            <p className="mt-3 text-slate-300">Slow laptop? Broken screen? Won't charge? Our technicians diagnose and fix every brand — hardware, software and upgrades.</p>
            <Link to="/services" className="btn-primary mt-8">Book a repair <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </Reveal>
      <Reveal from="right">
        <div className="group relative h-full overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-brand-700 to-navy-800 p-8 text-white sm:p-10">
          <LaptopArt className="absolute -bottom-10 -right-12 w-52 opacity-90 transition duration-700 group-hover:-translate-y-3 sm:w-64" />
          <div className="relative max-w-[19rem] pb-24 sm:pb-0">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 backdrop-blur"><RefreshCw className="h-6 w-6" /></span>
            <h3 className="mt-6 text-3xl font-bold">Upgrade your laptop today</h3>
            <p className="mt-3 text-brand-100">Trade in your old laptop and pay only the difference for a newer, faster one through our exchange programme.</p>
            <Link to="/services#exchange" className="btn mt-8 bg-white text-brand-700 hover:bg-brand-50">How exchange works <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

function BrandBoard() {
  return (
    <section className="container-x py-10">
      <Reveal from="zoom">
        <div className="card overflow-hidden p-4 sm:p-8">
          <img src={asset('banner.webp')} alt="Loyal Tech — any brand of computer available here: HP, Apple, Acer, Samsung, Lenovo, Toshiba, Dell" className="mx-auto w-full max-w-4xl" loading="lazy" />
        </div>
      </Reveal>
    </section>
  )
}

function WhyUs() {
  const items = [
    { i: ShieldCheck, t: 'Genuine & tested', d: 'Every device is checked by our technicians before it leaves the shop.' },
    { i: BadgeCheck, t: 'Honest condition', d: 'New, refurbished or used — clearly labelled, with no surprises.' },
    { i: Truck, t: 'Delivery in Kigali', d: 'Order online or on WhatsApp and we bring it to you.' },
    { i: Wrench, t: 'Support after sale', d: 'Repairs, upgrades and advice whenever you need them.' },
  ]
  return (
    <section className="container-x py-20">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow justify-center">Why Loyal Tech</p>
        <h2 className="mt-3 text-4xl font-bold text-navy-900 sm:text-5xl">Technology you can trust.</h2>
      </Reveal>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ i: I, t, d }, n) => (
          <Reveal key={t} delay={n * 100}>
            <div className="card h-full p-7 transition duration-500 hover:-translate-y-1">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30"><I className="h-7 w-7" /></span>
              <h3 className="mt-6 text-lg font-bold text-navy-900">{t}</h3>
              <p className="mt-2 text-slate-600">{d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Cta() {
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
            <h2 className="text-4xl font-bold sm:text-5xl">Can't find what you need?</h2>
            <p className="mt-4 text-lg text-slate-300">Tell us the model and your budget — we'll send photos and prices straight to your WhatsApp.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I am looking for: ')} target="_blank" rel="noreferrer" className="btn-whatsapp !px-8 !py-4 text-base"><MessageCircle className="h-5 w-5" /> Send a request</a>
              <Link to="/contact" className="btn-ghost !px-8 !py-4 text-base">Contact us</Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export default function Home() {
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
      <Categories />
      <ProductRow eyebrow="Hand-picked" title="Featured products" items={featured} ratings={ratings} />
      <SetupBuilder />
      <Services />
      <ProductRow eyebrow="Just in" title="New arrivals" items={latest} ratings={ratings} />
      <BrandBoard />
      <WhyUs />
      <Cta />
    </>
  )
}
