import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, MessageCircle, RefreshCw, ShieldCheck, Truck, Wrench, Zap } from 'lucide-react'
import { supabase, PRODUCT_SELECT, type Product } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useRatings, useTitle } from '../lib/hooks'
import { waLink } from '../lib/format'
import { ProductCard, ProductSkeleton, categoryIcon } from '../components/ui'

const BRANDS = ['HP', 'Lenovo', 'Dell', 'Apple', 'Acer', 'Samsung', 'Asus', 'Toshiba', 'Sony', 'Fujitsu']

export default function Home() {
  useTitle('')
  const { categories, settings } = useStore()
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
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="hero-grid absolute inset-0" />
        <div className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="container-x relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-brand-100">
              <BadgeCheck className="h-4 w-4 text-brand-500" /> Rwanda's computer solution partner
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
              Any brand of computer.<br />
              <span className="bg-gradient-to-r from-brand-500 to-sky-300 bg-clip-text text-transparent">Available here.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-slate-300">
              Laptops, desktops, phones, storage, networking and accessories from HP, Lenovo, Dell, Apple and more — with honest prices, genuine products and expert repairs in Kigali.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary !px-7 !py-3.5 text-base">Shop now <ArrowRight className="h-4 w-4" /></Link>
              <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I am looking for a laptop.')} target="_blank" rel="noreferrer" className="btn-whatsapp !px-7 !py-3.5 text-base">
                <MessageCircle className="h-5 w-5" /> Order on WhatsApp
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-300">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-500" /> Genuine products</span>
              <span className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-500" /> Delivery in Kigali</span>
              <span className="flex items-center gap-2"><Wrench className="h-4 w-4 text-brand-500" /> Repair services</span>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="relative mx-auto aspect-square max-w-md">
              <div className="absolute inset-8 rounded-[2.5rem] bg-gradient-to-br from-brand-600 to-navy-800 shadow-2xl shadow-brand-900/50" />
              <div className="absolute inset-0 grid grid-cols-2 gap-4 p-4">
                {categories.slice(0, 4).map((c, i) => {
                  const Icon = categoryIcon(c.slug)
                  return (
                    <Link key={c.id} to={`/shop?category=${c.slug}`} className={`flex flex-col justify-between rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-md transition hover:bg-white/20 ${i % 2 ? 'translate-y-8' : ''}`}>
                      <Icon className="h-10 w-10 text-sky-200" strokeWidth={1.4} />
                      <span className="font-bold">{c.name}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, t: 'Genuine & tested', d: 'Every device checked before sale' },
            { icon: Truck, t: 'Fast delivery', d: 'Across Kigali, same or next day' },
            { icon: RefreshCw, t: 'Exchange programme', d: 'Trade in your old laptop' },
            { icon: Zap, t: 'Expert repairs', d: 'Diagnosis, upgrades, software' },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="h-6 w-6" /></span>
              <div><p className="font-bold text-navy-900">{t}</p><p className="text-sm text-slate-500">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-x py-16">
        <div className="flex items-end justify-between gap-4">
          <div><p className="eyebrow">Browse</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">Shop by category</h2></div>
          <Link to="/shop" className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:underline sm:flex">All products <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {categories.map((c) => {
            const Icon = categoryIcon(c.slug)
            return (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className="card group flex flex-col items-center gap-3 px-3 py-6 text-center transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-lg">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-50 text-navy-800 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="h-7 w-7" strokeWidth={1.6} /></span>
                <span className="text-sm font-semibold text-slate-800">{c.name}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* FEATURED */}
      <section className="container-x">
        <div className="flex items-end justify-between gap-4">
          <div><p className="eyebrow">Hand-picked</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">Featured products</h2></div>
          <Link to="/shop" className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {featured === null ? Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />) : featured.map((p) => <ProductCard key={p.id} p={p} rating={ratings[p.id]} />)}
        </div>
      </section>

      {/* SERVICES BANNER */}
      <section className="container-x mt-20 grid gap-5 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
          <div className="hero-grid absolute inset-0" />
          <div className="relative">
            <Wrench className="h-10 w-10 text-brand-500" />
            <h3 className="mt-5 text-2xl font-extrabold sm:text-3xl">Computer repair services</h3>
            <p className="mt-3 max-w-md text-slate-300">Slow laptop? Broken screen? Won't charge? Our technicians diagnose and fix all brands — hardware, software and upgrades.</p>
            <Link to="/services" className="btn-primary mt-7">Book a repair <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
        <div id="exchange" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 p-8 text-white sm:p-10">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="relative">
            <RefreshCw className="h-10 w-10 text-sky-200" />
            <h3 className="mt-5 text-2xl font-extrabold sm:text-3xl">Upgrade your laptop today</h3>
            <p className="mt-3 max-w-md text-brand-100">Bring your old laptop, get a fair value for it, and pay only the difference for a newer one through our exchange programme.</p>
            <Link to="/services#exchange" className="btn mt-7 bg-white text-brand-700 hover:bg-brand-50">How exchange works <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="container-x mt-20">
        <div><p className="eyebrow">Just in</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">New arrivals</h2></div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {latest === null ? Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />) : latest.map((p) => <ProductCard key={p.id} p={p} rating={ratings[p.id]} />)}
        </div>
      </section>

      {/* BRANDS */}
      <section className="mt-20 border-y border-slate-200 bg-white">
        <div className="container-x py-10">
          <p className="text-center text-xs font-bold uppercase tracking-[.2em] text-slate-400">Brands we sell & repair</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {BRANDS.map((b) => (
              <Link key={b} to={`/shop?q=${b}`} className="text-xl font-extrabold tracking-tight text-slate-300 transition hover:text-navy-900">{b}</Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-x mt-20">
        <div className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-14 text-center text-white sm:px-16">
          <div className="hero-grid absolute inset-0" />
          <div className="absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Can't find what you need?</h2>
            <p className="mx-auto mt-4 max-w-xl text-slate-300">Tell us the model and budget — we source any brand of computer or accessory and send you photos and prices straight on WhatsApp.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I am looking for: ')} target="_blank" rel="noreferrer" className="btn-whatsapp !px-7 !py-3.5"><MessageCircle className="h-5 w-5" /> Send a request</a>
              <Link to="/contact" className="btn !px-7 !py-3.5 border border-white/20 text-white hover:bg-white/10">Contact us</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
