import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock, Heart, Mail, User, MapPin, Menu, MessageCircle, Phone, Search, ShoppingCart, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { waLink } from '../lib/format'
import { Instagram, Logo } from './ui'
import { useScrollY } from './Motion'
import Assistant from './Assistant'

const NAV = [
  { to: '/shop', label: 'Shop' },
  { to: '/request', label: 'Request a product' },
  { to: '/services', label: 'Repairs & Services' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
]

function Header() {
  const { cartCount, wishlist, settings, categories, session, profile } = useStore()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const loc = useLocation()
  const scrolled = useScrollY() > 24
  useEffect(() => { setOpen(false) }, [loc.pathname])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    nav(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
  }

  return (
    <header className="sticky top-0 z-40">
      {settings.announcement && (
        <div className="bg-gradient-to-r from-navy-950 via-navy-800 to-navy-950 text-center text-xs font-medium text-slate-300">
          <div className="container-x flex items-center justify-center gap-2 py-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-500" /> {settings.announcement}
          </div>
        </div>
      )}
      <div className={`border-b bg-white/85 backdrop-blur-xl transition-shadow duration-300 ${scrolled ? 'border-slate-200 shadow-[0_8px_30px_-12px_rgba(15,23,42,.18)]' : 'border-transparent'}`}>
        <div className="container-x flex h-[72px] items-center gap-4">
          <Logo />
          <form onSubmit={submit} className="relative mx-4 hidden flex-1 md:block lg:mx-10">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search laptops, SSDs, routers, chargers…" className="input !rounded-full !py-2.5 pl-11" />
          </form>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <Link to="/account" className="relative hidden h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:flex" aria-label="My account">
              {session ? <span className="grid h-8 w-8 place-items-center rounded-full bg-navy-900 text-xs font-bold text-white">{(profile?.full_name || session.user.email || '?')[0].toUpperCase()}</span> : <User className="h-5 w-5" />}
              <span className="hidden md:inline">{session ? 'Account' : 'Sign in'}</span>
            </Link>
            <Link to="/wishlist" className="relative grid h-11 w-11 place-items-center rounded-full text-slate-700 hover:bg-slate-100" aria-label="Wishlist">
              <Heart className="h-5 w-5" />
              {wishlist.length > 0 && <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{wishlist.length}</span>}
            </Link>
            <Link to="/cart" className="relative grid h-11 w-11 place-items-center rounded-full text-slate-700 hover:bg-slate-100" aria-label="Cart">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
            </Link>
            <button onClick={() => setOpen((o) => !o)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-slate-100 lg:hidden" aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <nav className="hidden border-t border-slate-100 lg:block">
          <div className="container-x flex h-12 items-center gap-1">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-slate-100 hover:text-navy-900'}`}>
                {n.label}
              </NavLink>
            ))}
            <span className="mx-2 h-5 w-px bg-slate-200" />
            {categories.slice(0, 3).map((c, i) => (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className={`whitespace-nowrap px-2.5 py-2 text-sm text-slate-500 hover:text-brand-700 ${i > 0 ? 'hidden xl:block' : ''}`}>{c.name}</Link>
            ))}
            <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="ml-auto hidden items-center gap-2 whitespace-nowrap text-sm font-semibold text-navy-900 xl:flex">
              <Phone className="h-4 w-4 text-brand-600" /> {settings.phone}
            </a>
          </div>
        </nav>
      </div>
      {open && (
        <div className="border-b border-slate-200 bg-white shadow-xl lg:hidden">
          <div className="container-x space-y-1 py-4">
            <form onSubmit={submit} className="relative mb-3 md:hidden">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input !rounded-full pl-11" />
            </form>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className="block rounded-xl px-4 py-3 font-semibold text-slate-800 hover:bg-slate-50">{n.label}</NavLink>
            ))}
            <NavLink to="/account" className="flex items-center gap-2 rounded-xl px-4 py-3 font-semibold text-slate-800 hover:bg-slate-50"><User className="h-4 w-4" /> {session ? 'My account' : 'Sign in'}</NavLink>
            <a href={waLink(settings.whatsapp, 'Hello Loyal Tech!')} target="_blank" rel="noreferrer" className="btn-whatsapp mt-2 w-full">
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  )
}

function Footer() {
  const { settings, categories } = useStore()
  return (
    <footer className="relative mt-24 overflow-hidden bg-navy-950 text-slate-400">
      <div className="hero-grid absolute inset-0 opacity-60" />
      <div className="absolute -top-32 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[100px]" />
      <div className="container-x relative grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-5 text-sm leading-relaxed">Every brand of computer, under one roof. Genuine laptops, accessories and expert repairs in Kigali, Rwanda.</p>
          <div className="mt-5 flex gap-2">
            <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid h-10 w-10 place-items-center rounded-full bg-white/5 hover:bg-brand-600 hover:text-white"><Instagram className="h-4 w-4" /></a>
            <a href={waLink(settings.whatsapp, 'Hello Loyal Tech!')} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid h-10 w-10 place-items-center rounded-full bg-white/5 hover:bg-[#25D366] hover:text-white"><MessageCircle className="h-4 w-4" /></a>
            <a href={`mailto:${settings.email}`} aria-label="Email" className="grid h-10 w-10 place-items-center rounded-full bg-white/5 hover:bg-brand-600 hover:text-white"><Mail className="h-4 w-4" /></a>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.map((c) => <li key={c.id}><Link to={`/shop?category=${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Company</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/about" className="hover:text-white">About us</Link></li>
            <li><Link to="/services" className="hover:text-white">Repairs & services</Link></li>
            <li><Link to="/services#exchange" className="hover:text-white">Laptop exchange programme</Link></li>
            <li><Link to="/request" className="hover:text-white">Request a product</Link></li>
            <li><Link to="/account" className="hover:text-white">My account</Link></li>
            <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link to="/wishlist" className="hover:text-white">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Visit us</h3>
          <ul className="mt-4 space-y-3.5 text-sm">
            <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{settings.address}</li>
            <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /><a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="hover:text-white">{settings.phone}</a></li>
            <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /><a href={`mailto:${settings.email}`} className="break-all hover:text-white">{settings.email}</a></li>
            <li className="flex gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{settings.hours}</li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs sm:flex-row">
          <span>© {new Date().getFullYear()} Loyal Tech. All rights reserved.</span>
          <span>Prices in Rwandan Francs (RWF) · <Link to="/admin" className="hover:text-white">Staff login</Link></span>
        </div>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { settings, toast } = useStore()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <Assistant />
      <a
        href={waLink(settings.whatsapp, 'Hello Loyal Tech, I would like some help.')}
        target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
        className="pulse-ring fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#25D366] py-3.5 pl-4 pr-5 font-semibold text-white shadow-xl shadow-green-700/30 transition hover:scale-105"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-white"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2C18.1 1.3 15.1 0 12 0 5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12 0-3.2-1.2-6.2-3.6-8.4z" /></svg>
        <span className="hidden sm:inline">WhatsApp us</span>
      </a>
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy-900 px-5 py-3 text-sm font-medium text-white shadow-2xl">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-400" />{toast}</span>
        </div>
      )}
    </div>
  )
}
