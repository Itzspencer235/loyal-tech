import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { ExternalLink, FileCheck2, BarChart3, Inbox, PackageSearch, Tag, LayoutDashboard, LogOut, Menu, Package, Settings, ShieldAlert, ShoppingBag, Star, X } from 'lucide-react'
import { IS_DEMO, supabase } from '../../lib/supabase'
import { Logo } from '../../components/ui'
import { ADMIN } from '../../lib/adminPath'
import { AlertToasts, EnableAlerts, useAdminAlerts, useAdminApp } from './AdminAlerts'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'password' | 'link'>('link')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const google = async () => {
    setMsg(null)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}${ADMIN}` } })
    if (error) setMsg({ ok: false, text: 'Google sign-in is not available. Use the password option.' })
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'link') {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}${ADMIN}` } })
      setMsg(error ? { ok: false, text: error.message } : { ok: true, text: 'Check your email — we sent you a secure login link.' })
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ ok: false, text: error.message })
    }
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen place-items-center bg-navy-900 p-4">
      <div className="hero-grid fixed inset-0" />
      <form onSubmit={submit} className="card relative w-full max-w-md space-y-5 p-8 shadow-2xl">
        <Logo />
        <div><h1 className="text-2xl font-extrabold text-navy-900">Staff dashboard</h1><p className="text-sm text-slate-500">Manage products, prices, orders and reviews.</p></div>
        <button type="button" onClick={google} className="btn-outline w-full !py-3.5">Continue with Google</button>
        <p className="text-center text-xs text-slate-400">No email needed. Only approved staff emails can enter.</p>
        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          {(['link', 'password'] as const).map((m) => (
            <button type="button" key={m} onClick={() => { setMode(m); setMsg(null) }} className={`rounded-lg py-2 ${mode === m ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{m === 'link' ? 'Email link' : 'Password'}</button>
          ))}
        </div>
        <div><label className="label" htmlFor="a-email">Email</label><input id="a-email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {mode === 'password' && <div><label className="label" htmlFor="a-pw">Password</label><input id="a-pw" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>}
        {msg && <p className={`rounded-xl p-3 text-sm font-medium ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
        <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Please wait…' : mode === 'link' ? 'Send login link' : 'Sign in'}</button>
        <Link to="/" className="block text-center text-sm text-slate-500 hover:text-brand-700">← Back to website</Link>
      </form>
    </div>
  )
}

const NAV = [
  { to: ADMIN, end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: `${ADMIN}/products`, icon: Package, label: 'Products' },
  { to: `${ADMIN}/orders`, icon: ShoppingBag, label: 'Orders' },
  { to: `${ADMIN}/invoices`, icon: FileCheck2, label: 'Verify invoice' },
  { to: `${ADMIN}/reports`, icon: BarChart3, label: 'Reports' },
  { to: `${ADMIN}/promos`, icon: Tag, label: 'Promo codes' },
  { to: `${ADMIN}/requests`, icon: PackageSearch, label: 'Requests' },
  { to: `${ADMIN}/reviews`, icon: Star, label: 'Reviews' },
  { to: `${ADMIN}/messages`, icon: Inbox, label: 'Messages' },
  { to: `${ADMIN}/settings`, icon: Settings, label: 'Settings' },
]

export default function AdminShell() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [admin, setAdmin] = useState<boolean | null>(null)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  useAdminApp()
  const al = useAdminAlerts()

  useEffect(() => {
    document.title = 'Dashboard | Loyal Tech'
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) { setAdmin(null); return }
    supabase.rpc('is_admin').then(({ data }) => setAdmin(Boolean(data)))
  }, [session])

  if (session === undefined || (session && admin === null)) return <div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /></div>
  if (!session) return <Login />
  if (!admin) return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="card max-w-md p-8 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
        <h1 className="mt-4 text-xl font-bold">No access</h1>
        <p className="mt-2 text-slate-500">{session.user.email} is not a Loyal Tech admin account.</p>
        <button onClick={() => supabase.auth.signOut()} className="btn-dark mt-6">Sign out</button>
      </div>
    </div>
  )

  const Side = (
    <div className="flex h-full flex-col bg-navy-950 p-5 text-slate-300">
      <Logo light />
      <nav className="mt-10 space-y-1">
        {NAV.map(({ to, end, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${isActive ? 'bg-brand-600 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
            <Icon className="h-5 w-5" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t border-white/10 pt-5">
        <EnableAlerts perm={al.perm} enable={al.enable} />
        <Link to="/" target={IS_DEMO ? undefined : '_blank'} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold hover:bg-white/5 hover:text-white"><ExternalLink className="h-5 w-5" /> View website</Link>
        <button onClick={() => supabase.auth.signOut()} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold hover:bg-white/5 hover:text-white"><LogOut className="h-5 w-5" /> Sign out</button>
        <p className="truncate px-4 pt-2 text-xs text-slate-500">{session.user.email}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block">{Side}</aside>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Logo /><button onClick={() => setOpen(true)} aria-label="Menu" className="grid h-10 w-10 place-items-center"><Menu className="h-5 w-5" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72">{Side}<button onClick={() => setOpen(false)} className="absolute right-4 top-5 text-white" aria-label="Close"><X /></button></div>
        </div>
      )}
      <main className="min-w-0 p-4 sm:p-8"><Outlet /></main>
      <AlertToasts alerts={al.alerts} dismiss={al.dismiss} go={(u) => navigate(u)} />
    </div>
  )
}
