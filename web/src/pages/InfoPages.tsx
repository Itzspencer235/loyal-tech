import { useT } from '../lib/i18n'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Check, ChevronDown, Clock, Cpu, HardDrive, Headphones, Laptop, Mail, MapPin, MessageCircle,
  MonitorSmartphone, Network, Phone, RefreshCw, Send, ShieldCheck, Sparkles, Truck, Users, Wrench, SearchX,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { useTitle } from '../lib/hooks'
import { waLink } from '../lib/format'
import { callStorefront, IS_DEMO } from '../lib/supabase'
import { Empty, Instagram, PageHeader } from '../components/ui'
import { Reveal } from '../components/Motion'

const SERVICES = [
  { icon: Wrench, t: 'Hardware repair', d: 'Screens, keyboards, hinges, charging ports, batteries and motherboard faults for all major laptop and desktop brands.' },
  { icon: HardDrive, t: 'Upgrades (SSD & RAM)', d: 'Make an old computer feel new: SSD installation, RAM upgrades and data migration from your old drive.' },
  { icon: Cpu, t: 'Software & OS', d: 'Windows and macOS installation, drivers, Microsoft Office, antivirus, virus removal and speed optimisation.' },
  { icon: Network, t: 'Networking setup', d: 'Routers, 4G LTE modems, Wi-Fi extenders and small office network installation and configuration.' },
  { icon: MonitorSmartphone, t: 'Data recovery & backup', d: 'Recover files from failing drives and set up reliable backups so you never lose important work again.' },
  { icon: Headphones, t: 'Business IT supply', d: 'Equipping an office or school? Get a quote for multiple laptops, desktops, printers and accessories.' },
]

export function ServicesPage() {
  const tr = useT()
  useTitle('Repairs & services')
  const { settings } = useStore()
  return (
    <>
      <PageHeader art="monitor" eyebrow={tr('Services')} title={tr('Expert computer repairs & IT services')} text={tr('From a cracked screen to a full office setup — our technicians handle every brand, with honest diagnosis before any work begins.')} />
      <section className="container-x py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(({ icon: Icon, t, d }, n) => (
            <Reveal key={t} delay={(n % 3) * 100}><div className="card group h-full p-7 transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-xl hover:shadow-slate-200/60">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="h-7 w-7" /></span>
              <h3 className="mt-5 text-lg font-bold text-navy-900">{tr(t)}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{tr(d)}</p>
              <a href={waLink(settings.whatsapp, `Hello Loyal Tech, I need help with: ${tr(t)}.`)} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">{tr('Ask for a quote')} <ArrowRight className="h-4 w-4" /></a>
            </div></Reveal>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-x">
          <p className="eyebrow text-center">{tr('How it works')}</p>
          <h2 className="mt-2 text-center text-3xl font-extrabold tracking-tight text-navy-900">{tr('Repairs in 4 simple steps')}</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {[
              ['Contact us', 'Describe the problem on WhatsApp or bring your device to the shop.'],
              ['Free diagnosis', 'We inspect the device and explain the fault clearly.'],
              ['Approve the quote', 'You get the price and time upfront — no surprises.'],
              ['Pick up & go', 'We test everything before handing your device back.'],
            ].map(([t, d], i) => (
              <div key={t} className="relative text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-navy-900 text-xl font-extrabold text-white ring-8 ring-brand-50">{i + 1}</span>
                <h3 className="mt-5 font-bold text-navy-900">{tr(t)}</h3>
                <p className="mt-2 text-sm text-slate-600">{tr(d)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="exchange" className="container-x scroll-mt-40 py-16">
        <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 to-navy-700 p-8 text-white sm:p-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-200"><RefreshCw className="h-3.5 w-3.5" /> {tr('Exchange programme')}</span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">{tr('Upgrade your laptop — pay only the difference')}</h2>
            <p className="mt-4 text-slate-300">{tr('Your old laptop still has value. Bring it in, we assess it on the spot, and its value goes towards a newer, faster machine from our stock.')}</p>
            <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I want to exchange my laptop. My current laptop is: ')} target="_blank" rel="noreferrer" className="btn-whatsapp mt-8"><MessageCircle className="h-5 w-5" /> {tr('Get a trade-in value')}</a>
          </div>
          <ul className="space-y-4">
            {['Send us your laptop model and condition on WhatsApp', 'Bring it to the shop for a quick check', 'Receive a fair trade-in offer', 'Choose your new laptop and pay the difference'].map((s) => (
              <li key={s} className="flex items-start gap-3 rounded-2xl bg-white/5 p-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600"><Check className="h-4 w-4" /></span><span className="pt-0.5">{tr(s)}</span></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}

export function AboutPage() {
  const tr = useT()
  useTitle('About us')
  return (
    <>
      <PageHeader art="laptop" eyebrow={tr('About Loyal Tech')} title={tr('Your trusted computer partner in Rwanda')} text={tr('We help students, professionals and businesses get the right technology at the right price — and keep it running.')} />

      <section className="container-x grid items-center gap-12 py-16 lg:grid-cols-2">
        <div>
          <p className="eyebrow">{tr('Our story')}</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">{tr('Any brand of computer, available here')}</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-slate-600">
            <p>{tr('Loyal Tech started with a simple idea: buying a computer in Kigali should be easy, honest and reliable. Whether you need HP, Lenovo, Dell, Apple, Acer or another brand, we find the right machine for your work and your budget.')}</p>
            <p>{tr('Beyond sales, we stand behind what we sell. Our repair and upgrade services keep your devices running, and our exchange programme lets you move to a better laptop without starting from zero.')}</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className="btn-primary">{tr('Explore products')}</Link>
            <Link to="/contact" className="btn-outline">{tr('Visit the shop')}</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: Laptop, t: 'All major brands', d: 'Laptops, desktops, phones and accessories' },
            { icon: ShieldCheck, t: 'Genuine products', d: 'Tested before every sale' },
            { icon: Wrench, t: 'In-house repairs', d: 'Skilled technicians for every brand' },
            { icon: Users, t: 'Personal service', d: 'Real advice, before and after you buy' },
          ].map(({ icon: Icon, t, d }, i) => (
            <div key={t} className={`card p-6 ${i % 2 ? 'translate-y-6' : ''}`}>
              <Icon className="h-8 w-8 text-brand-600" />
              <h3 className="mt-4 font-bold text-navy-900">{tr(t)}</h3>
              <p className="mt-1 text-sm text-slate-500">{tr(d)}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white py-16">
        <div className="container-x">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-navy-900">{tr('What we stand for')}</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: BadgeCheck, t: 'Honesty', d: 'Clear prices, clear condition descriptions and straight answers about every product.' },
              { icon: Sparkles, t: 'Quality', d: 'We only sell devices we would use ourselves, checked and ready to work from day one.' },
              { icon: Truck, t: 'Convenience', d: 'Order online, on WhatsApp or in store — with delivery across Kigali.' },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl bg-slate-50 p-8 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-navy-900 text-white"><Icon className="h-7 w-7" /></span>
                <h3 className="mt-5 text-lg font-bold text-navy-900">{tr(t)}</h3>
                <p className="mt-2 text-slate-600">{tr(d)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

const FAQS = [
  ['How do I place an order?', 'Add products to your cart and check out — no online payment is required. We will call or WhatsApp you to confirm availability, delivery and payment. You can also tap “Order on WhatsApp” on any product.'],
  ['How can I pay?', 'You can pay at the shop, on delivery, or by Mobile Money once we confirm your order.'],
  ['Do you deliver?', 'Yes, we deliver across Kigali. The delivery fee depends on your location and is confirmed before dispatch. You can also pick up your order at the shop.'],
  ['Are your products genuine?', 'Yes. Every device is checked before sale, and the condition (brand new, refurbished or used) is clearly shown on each product page.'],
  ['What is the difference between new, refurbished and used?', 'New devices are sealed and unused. Refurbished devices have been professionally restored and tested. Used devices are pre-owned in good working condition, checked by our technicians.'],
  ['Can I exchange my old laptop?', 'Yes — through our exchange programme we assess your laptop and its value goes towards a newer one. Send us the model on WhatsApp to start.'],
  ['Do you repair all brands?', 'We repair HP, Lenovo, Dell, Apple, Acer, Asus, Toshiba and most other brands — hardware and software.'],
  ['The product I want is not on the website. Can you get it?', 'Very likely. Send us the model and your budget on WhatsApp and we will check availability and send photos and prices.'],
]

export function FaqPage() {
  const tr = useT()
  useTitle('FAQ')
  const { settings } = useStore()
  const [open, setOpen] = useState<number | null>(0)
  return (
    <>
      <PageHeader art="keyboard" eyebrow={tr('Help centre')} title={tr('Frequently asked questions')} text={tr('Everything you need to know about ordering, delivery, payment and repairs.')} />
      <section className="container-x max-w-3xl py-16">
        <div className="space-y-3">
          {FAQS.map(([q, a], i) => (
            <Reveal key={q} delay={i * 50}><div className="card overflow-hidden">
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold text-navy-900">
                {tr(q)}<ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <p className="px-6 pb-6 leading-relaxed text-slate-600">{tr(a)}</p>}
            </div></Reveal>
          ))}
        </div>
        <div className="card mt-10 flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:text-left">
          <div className="flex-1"><h3 className="text-lg font-bold">{tr('Still have a question?')}</h3><p className="text-slate-500">{tr('Our team usually replies within minutes on WhatsApp.')}</p></div>
          <a href={waLink(settings.whatsapp, 'Hello Loyal Tech, I have a question: ')} target="_blank" rel="noreferrer" className="btn-whatsapp"><MessageCircle className="h-5 w-5" /> {tr('Ask us')}</a>
        </div>
      </section>
    </>
  )
}

export function ContactPage() {
  const tr = useT()
  useTitle('Contact us')
  const { settings } = useStore()
  const [f, setF] = useState({ name: '', phone: '', email: '', subject: 'Product enquiry', message: '', website: '' })
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [err, setErr] = useState('')
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('busy'); setErr('')
    try {
      await callStorefront({ action: 'contact', ...f })
      setState('done')
    } catch (e) {
      setErr((e as Error).message); setState('idle')
    }
  }

  const cards = [
    { icon: MessageCircle, t: 'WhatsApp', v: settings.phone, href: waLink(settings.whatsapp, 'Hello Loyal Tech!'), c: 'bg-[#25D366]/10 text-[#128C7E]' },
    { icon: Phone, t: 'Call us', v: settings.phone, href: `tel:${settings.phone.replace(/\s/g, '')}`, c: 'bg-brand-50 text-brand-600' },
    { icon: Mail, t: 'Email', v: settings.email, href: `mailto:${settings.email}`, c: 'bg-amber-50 text-amber-600' },
    { icon: Instagram, t: 'Instagram', v: `@${settings.instagram}`, href: `https://instagram.com/${settings.instagram}`, c: 'bg-pink-50 text-pink-600' },
  ]

  return (
    <>
      <PageHeader art="keyboard" eyebrow={tr('Contact')} title={tr("Let's talk")} text={tr("Questions about a product, a repair or a bulk order? Reach us on any channel — we're happy to help.")} />
      <section className="container-x -mt-10 relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ icon: Icon, t, v, href, c }) => (
          <a key={t} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="card flex items-center gap-4 p-5 shadow-lg shadow-slate-200/50 transition hover:-translate-y-0.5 hover:border-brand-500">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${c}`}><Icon className="h-6 w-6" /></span>
            <span className="min-w-0"><span className="block text-xs font-bold uppercase tracking-wider text-slate-400">{tr(t)}</span><span className="block truncate font-semibold text-navy-900">{v}</span></span>
          </a>
        ))}
      </section>

      <section className="container-x grid gap-8 py-16 lg:grid-cols-[1.2fr_1fr]">
        <div className="card p-6 sm:p-8">
          {state === 'done' ? (
            <div className="flex flex-col items-center py-12 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-green-50 text-green-600"><Check className="h-8 w-8" /></span>
              <h2 className="mt-5 text-2xl font-bold">{tr('Message sent!')}</h2>
              <p className="mt-2 max-w-sm text-slate-500">{tr("Thanks, {name}. We'll get back to you as soon as possible.", { name: f.name.split(' ')[0] })}</p>
              <button onClick={() => { setF({ ...f, message: '' }); setState('idle') }} className="btn-outline mt-6">{tr('Send another message')}</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <div><h2 className="text-2xl font-bold text-navy-900">{tr('Send us a message')}</h2><p className="mt-1 text-slate-500">{tr('We reply by phone, WhatsApp or email.')}</p></div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="m-name">{tr('Full name *')}</label><input id="m-name" required className="input" value={f.name} onChange={upd('name')} /></div>
                <div><label className="label" htmlFor="m-phone">{tr('Phone / WhatsApp')}</label><input id="m-phone" type="tel" className="input" value={f.phone} onChange={upd('phone')} /></div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="m-email">{tr('Email')}</label><input id="m-email" type="email" className="input" value={f.email} onChange={upd('email')} /></div>
                <div>
                  <label className="label" htmlFor="m-sub">{tr('Subject')}</label>
                  <select id="m-sub" className="input" value={f.subject} onChange={upd('subject')}>
                    {['Product enquiry', 'Repair request', 'Laptop exchange', 'Bulk / business order', 'Other'].map((s) => <option key={s} value={s}>{tr(s)}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="label" htmlFor="m-msg">{tr('Message *')}</label><textarea id="m-msg" required className="input min-h-36" value={f.message} onChange={upd('message')} /></div>
              <input tabIndex={-1} autoComplete="off" value={f.website} onChange={upd('website')} className="hidden" aria-hidden />
              {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
              <button disabled={state === 'busy'} className="btn-primary w-full !py-3.5 sm:w-auto"><Send className="h-4 w-4" /> {state === 'busy' ? 'Sending…' : 'Send message'}</button>
            </form>
          )}
        </div>
        <div className="space-y-5">
          <div className="card overflow-hidden">
            {IS_DEMO ? (
              <a href="https://www.google.com/maps/search/?api=1&query=BK+Headquarters+Kigali" target="_blank" rel="noreferrer" className="relative grid h-72 place-items-center overflow-hidden bg-navy-900 text-white">
                <div className="hero-grid absolute inset-0" />
                <span className="relative flex flex-col items-center gap-2 font-semibold"><MapPin className="h-10 w-10 text-brand-500" />{tr('Open in Google Maps')}<span className="text-xs font-normal text-slate-400">{tr('The live site shows an embedded map here')}</span></span>
              </a>
            ) : (
              <iframe title={tr('Loyal Tech location')} src="https://www.google.com/maps?q=BK+Headquarters+Kigali+Rwanda&output=embed" className="h-72 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            )}
            <div className="space-y-4 p-6">
              <p className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" /><span><b className="block text-navy-900">{tr('Visit the shop')}</b><span className="text-slate-600">{settings.address}</span></span></p>
              <p className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" /><span><b className="block text-navy-900">{tr('Opening hours')}</b><span className="text-slate-600">{settings.hours}</span></span></p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export function NotFoundPage() {
  const tr = useT()
  useTitle('Page not found')
  return <div className="container-x py-24"><Empty icon={SearchX} title={tr('Page not found')} text={tr("The page you're looking for doesn't exist or has moved.")} action={<Link to="/" className="btn-primary">{tr('Back to home')}</Link>} /></div>
}
