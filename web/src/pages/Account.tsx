import { useT } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Inbox, LayoutDashboard, LogOut, Mail, PackageSearch, Phone, ShoppingBag, User } from 'lucide-react'
import { supabase, type Order, type ProductRequest } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useTitle } from '../lib/hooks'
import { rwf, timeAgo } from '../lib/format'
import { Logo } from '../components/ui'
import { LaptopArt, MouseArt } from '../components/Devices'
import { Reveal } from '../components/Motion'
import { ADMIN } from '../lib/adminPath'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  )
}
function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path fill="#fff" d="M14 8.5V6.8c0-.8.5-1 .9-1H17V2.2L14 2.2c-3.3 0-4 2.4-4 4v2.3H8v3.7h2V22h4v-9.8h2.8l.4-3.7H14z" /></svg>
  )
}

function SignIn() {
  const tr = useT()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [stage, setStage] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const redirectTo = `${window.location.origin}/account`

  const oauth = async (provider: 'google' | 'facebook') => {
    setErr('')
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } })
    if (error) setErr(tr('{provider} sign-in is not available yet. Please use your email.', { provider: provider === 'google' ? 'Google' : 'Facebook' }))
  }
  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirectTo } })
    setBusy(false)
    if (error) setErr(error.message); else setStage('code')
  }
  const verify = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setErr(tr('That code is not valid or has expired. Try again.'))
  }

  return (
    <div className="relative grid min-h-[80vh] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#e6efff,#f5f7fb_60%)] px-4 py-16">
      <LaptopArt className="float-slow absolute -left-24 top-20 hidden w-[28rem] opacity-80 lg:block" />
      <MouseArt className="float-mid absolute bottom-16 right-24 hidden w-24 rotate-12 lg:block" />
      <Reveal from="zoom" className="relative w-full max-w-md">
        <div className="card p-8 shadow-2xl shadow-brand-600/10">
          <Logo />
          <h1 className="mt-8 text-3xl font-bold text-navy-900">{tr('Welcome')}</h1>
          <p className="mt-1 text-slate-500">{tr('Sign in to track your orders and requests, and check out faster.')}</p>
          <div className="mt-7 space-y-3">
            <button onClick={() => oauth('google')} className="btn-outline w-full !py-3.5"><GoogleIcon /> {tr('Continue with Google')}</button>
            <button onClick={() => oauth('facebook')} className="btn w-full !py-3.5 bg-[#1877F2] text-white hover:bg-[#166fe0]"><FacebookIcon /> {tr('Continue with Facebook')}</button>
          </div>
          <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400"><span className="h-px flex-1 bg-slate-200" />{tr('or with email')}<span className="h-px flex-1 bg-slate-200" /></div>
          {stage === 'email' ? (
            <form onSubmit={sendCode} className="space-y-3">
              <label className="label" htmlFor="si-email">{tr('Email address')}</label>
              <input id="si-email" type="email" required className="input" placeholder={tr('you@example.com')} value={email} onChange={(e) => setEmail(e.target.value)} />
              <button disabled={busy} className="btn-primary w-full !py-3.5"><Mail className="h-4 w-4" /> {busy ? 'Sending…' : 'Email me a sign-in code'}</button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-3">
              <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">{tr('We sent a 6-digit code to {email}. You can also tap the link in that email.', { email })}</p>
              <label className="label" htmlFor="si-code">{tr('Code')}</label>
              <input id="si-code" inputMode="numeric" autoComplete="one-time-code" required className="input text-center text-2xl font-bold tracking-[.5em]" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Checking…' : 'Sign in'}</button>
              <button type="button" onClick={() => setStage('email')} className="w-full text-sm font-semibold text-slate-500 hover:text-brand-700">{tr('Use another email')}</button>
            </form>
          )}
          {err && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
          <p className="mt-6 text-center text-xs text-slate-500">{tr('No password needed. You can always order as a guest too.')}</p>
        </div>
      </Reveal>
    </div>
  )
}

function ProfileForm({ onSaved }: { onSaved?: () => void }) {
  const tr = useT()
  const { session, profile, refreshProfile, notify } = useStore()
  const [name, setName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { setName(profile?.full_name ?? ''); setPhone(profile?.phone ?? '') }, [profile])
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[+0-9 ()-]{9,20}$/.test(phone.trim())) return setErr(tr('Please enter a valid phone number, e.g. 078 123 4567.'))
    setBusy(true); setErr('')
    const { error } = await supabase.from('profiles').upsert({ id: session!.user.id, full_name: name.trim(), phone: phone.trim(), email: session!.user.email ?? profile?.email ?? null })
    setBusy(false)
    if (error) return setErr(tr('Could not save. Please try again.'))
    await refreshProfile(); notify(tr('Profile saved')); onSaved?.()
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <div><label className="label" htmlFor="pf-name">{tr('Full name')}</label><input id="pf-name" required className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div><label className="label" htmlFor="pf-phone">{tr('Phone / WhatsApp')}</label><input id="pf-phone" type="tel" required className="input" placeholder="078 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      <div><label className="label" htmlFor="pf-email">{tr('Email')}</label><input id="pf-email" disabled className="input !bg-slate-50 text-slate-500" value={session?.user.email ?? profile?.email ?? ''} /></div>
      {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
      <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : <><Check className="h-4 w-4" /> {tr('Save')}</>}</button>
    </form>
  )
}

const STATUS: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700', ready: 'bg-violet-50 text-violet-700', confirmed: 'bg-amber-50 text-amber-700', completed: 'bg-green-50 text-green-700', cancelled: 'bg-slate-100 text-slate-500',
  sourcing: 'bg-amber-50 text-amber-700', quoted: 'bg-violet-50 text-violet-700', done: 'bg-green-50 text-green-700', declined: 'bg-slate-100 text-slate-500',
}

export default function AccountPage() {
  const tr = useT()
  useTitle('My account')
  const { session, profile, isAdmin } = useStore()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [requests, setRequests] = useState<ProductRequest[] | null>(null)

  useEffect(() => {
    if (!session) return
    const uid = session.user.id
    supabase.from('orders').select('*, order_items(*)').eq('user_id', uid).order('created_at', { ascending: false }).then(({ data }) => setOrders((data as Order[]) ?? []))
    supabase.from('product_requests').select('*').eq('user_id', uid).order('created_at', { ascending: false }).then(({ data }) => setRequests((data as ProductRequest[]) ?? []))
  }, [session])

  if (!session) return <SignIn />
  const needsProfile = profile && (!profile.phone || !profile.full_name)

  return (
    <div className="bg-[radial-gradient(ellipse_at_top,#e6efff,#f5f7fb_50%)]">
      <div className="container-x py-12">
        <Reveal className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-navy-900 text-2xl font-bold text-white">{(profile?.full_name || session.user.email || '?')[0].toUpperCase()}</span>
            <div><p className="text-sm text-slate-500">{tr('Welcome back')}</p><h1 className="text-3xl font-bold text-navy-900">{profile?.full_name || 'My account'}</h1></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && <Link to={ADMIN} className="btn-dark"><LayoutDashboard className="h-4 w-4" /> {tr('Staff dashboard')}</Link>}
            <button onClick={() => supabase.auth.signOut()} className="btn-outline"><LogOut className="h-4 w-4" /> {tr('Sign out')}</button>
          </div>
        </Reveal>

        {needsProfile && (
          <Reveal className="mt-8">
            <div className="card border-brand-200 p-6 sm:p-8">
              <h2 className="text-xl font-bold text-navy-900">{tr('Complete your profile')}</h2>
              <p className="mt-1 text-slate-500">{tr('Add your name and phone number so we can reach you about orders on WhatsApp.')}</p>
              <div className="mt-6 max-w-md"><ProfileForm /></div>
            </div>
          </Reveal>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <Reveal>
              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900"><ShoppingBag className="h-5 w-5 text-brand-600" /> {tr('My orders')}</h2>
                {orders === null ? <p className="mt-4 text-sm text-slate-400">{tr('Loading…')}</p> : orders.length === 0 ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-5"><p className="text-slate-500">{tr('No orders yet.')}</p><Link to="/shop" className="btn-primary !py-2.5">{tr('Start shopping')} <ArrowRight className="h-4 w-4" /></Link></div>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100">
                    {orders.map((o) => (
                      <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
                        <div><p className="font-semibold">{o.order_number} <span className="text-sm font-normal text-slate-400">· {timeAgo(o.created_at)}</span></p><p className="text-sm text-slate-500">{o.order_items?.map((i) => `${i.name} × ${i.qty}`).join(', ')}</p></div>
                        <div className="flex items-center gap-3"><b>{rwf(o.total)}</b><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${STATUS[o.status]}`}>{tr(o.status)}</span><Link to={`/track?order=${encodeURIComponent(o.order_number)}`} state={{ phone: o.phone }} className="text-sm font-semibold text-brand-700 underline">{tr('Track')}</Link></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Reveal>
            <Reveal>
              <div className="card p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900"><PackageSearch className="h-5 w-5 text-brand-600" /> {tr('My requests')}</h2>
                {requests === null ? <p className="mt-4 text-sm text-slate-400">{tr('Loading…')}</p> : requests.length === 0 ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-5"><p className="text-slate-500">{tr("Looking for something we don't list?")}</p><Link to="/request" className="btn-dark !py-2.5">{tr('Make a request')}</Link></div>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100">
                    {requests.map((r) => (
                      <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
                        <div><p className="font-semibold">{r.item} <span className="text-sm font-normal text-slate-400">· {r.request_number}</span></p><p className="text-sm text-slate-500">{r.budget ? `Budget ${rwf(r.budget)}` : 'No budget given'}{r.quote_price ? ` · Our price: ${rwf(r.quote_price)}` : ''}</p></div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${STATUS[r.status]}`}>{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Reveal>
          </div>
          <Reveal from="right">
            <div className="card p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900"><User className="h-5 w-5 text-brand-600" /> {tr('Profile')}</h2>
              <div className="mt-5"><ProfileForm /></div>
              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <Phone className="h-5 w-5 shrink-0 text-brand-600" /> {tr('Your phone number fills in automatically at checkout and on requests.')}
              </div>
              <Link to="/request" className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-navy-900 hover:bg-brand-50"><Inbox className="h-5 w-5 text-brand-600" /> {tr('Request a product with a photo')} <ArrowRight className="ml-auto h-4 w-4" /></Link>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  )
}
