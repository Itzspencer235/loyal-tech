import { sniffImage, MAX_PHOTO_BYTES } from '../lib/imageCheck'
import { useT } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ImagePlus, Loader2, MessageCircle, Search, Send, Sparkles, X } from 'lucide-react'
import { callStorefront, supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { useTitle } from '../lib/hooks'
import { rwf, waLink } from '../lib/format'
import { PageHeader } from '../components/ui'
import { Reveal } from '../components/Motion'

type Photo = { path: string; preview: string; uploading: boolean; error?: string }

const MAX = 4

export default function RequestPage() {
  const tr = useT()
  useTitle('Request a product')
  const { profile, session, settings } = useStore()
  const [photos, setPhotos] = useState<Photo[]>([])
  const [f, setF] = useState({ item: '', details: '', budget: '', condition: 'any', name: '', phone: '', email: '', website: '' })
  const [ai, setAi] = useState<{ busy: boolean; summary: string; err: string }>({ busy: false, summary: '', err: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    if (profile) setF((x) => ({ ...x, name: x.name || profile.full_name || '', phone: x.phone || profile.phone || '', email: x.email || profile.email || session?.user.email || '' }))
  }, [profile, session])

  const addFiles = async (files: FileList | null) => {
    if (!files) return
    const list = Array.from(files).slice(0, MAX - photos.length)
    for (const file of list) {
      const kind = await sniffImage(file)
      const path = `uploads/${crypto.randomUUID()}.${kind?.ext ?? 'bin'}`
      const preview = kind ? URL.createObjectURL(file) : ''
      setPhotos((p) => [...p, { path, preview, uploading: !!kind, error: kind ? undefined : tr('Only photos are allowed (JPG, PNG, WebP or HEIC)') }])
      if (!kind) continue
      if (file.size > MAX_PHOTO_BYTES) {
        setPhotos((p) => p.map((x) => (x.path === path ? { ...x, uploading: false, error: tr('Larger than 5 MB') } : x)))
        continue
      }
      const { error } = await supabase.storage.from('request-photos').upload(path, file, { contentType: kind.mime })
      setPhotos((p) => p.map((x) => (x.path === path ? { ...x, uploading: false, error: error ? tr('Upload failed') : undefined } : x)))
    }
  }

  const ready = photos.filter((p) => !p.uploading && !p.error)

  const identify = async () => {
    if (!ready[0]) return
    setAi({ busy: true, summary: '', err: '' })
    try {
      const r = await callStorefront<{ item: string; category: string; details: string }>({ action: 'identify', photo: ready[0].path })
      setF((x) => ({ ...x, item: x.item || r.item, details: x.details || r.details }))
      setAi({ busy: false, summary: `${r.item} — ${r.details}`, err: '' })
    } catch (e) {
      setAi({ busy: false, summary: '', err: (e as Error).message })
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (photos.some((p) => p.uploading)) return setErr(tr('Please wait for the photos to finish uploading.'))
    setBusy(true); setErr('')
    try {
      const r = await callStorefront<{ request_number: string }>({
        action: 'request', ...f, budget: f.budget.replace(/\D/g, ''), photos: ready.map((p) => p.path), ai_summary: ai.summary,
      })
      setDone(r.request_number)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    const text = `Hello Loyal Tech, I sent request ${done} on your website: ${f.item}${f.budget ? ` (budget ${rwf(Number(f.budget.replace(/\D/g, '')))})` : ''}.`
    return (
      <div className="container-x py-16">
        <Reveal from="zoom">
          <div className="card mx-auto max-w-xl overflow-hidden text-center">
            <div className="bg-navy-950 px-8 py-10 text-white">
              <CheckCircle2 className="mx-auto h-16 w-16 text-green-400" />
              <h1 className="mt-4 text-3xl font-bold">{tr('Request sent!')}</h1>
              <p className="mt-2 text-slate-300">{tr("We'll look for it and get back to you with photos and a price.")}</p>
              <p className="mt-4 inline-block rounded-xl bg-white/10 px-5 py-2 text-2xl font-bold tracking-wider">{done}</p>
              {f.email && <p className="mt-3 text-sm text-slate-300">{tr('We also sent this number to your email.')}</p>}
            </div>
            <div className="space-y-4 p-8">
              <a href={waLink(settings.whatsapp, text)} target="_blank" rel="noreferrer" className="btn-whatsapp w-full !py-4"><MessageCircle className="h-5 w-5" /> {tr('Also send it on WhatsApp')}</a>
              <div className="flex flex-wrap justify-center gap-3">
                <Link to={`/track?request=${done}`} state={{ phone: f.phone }} className="btn-outline">{tr('Track this request')}</Link>
                <Link to="/shop" className="btn-outline">{tr('Browse the shop')}</Link>
                {session && <Link to="/account" className="btn-outline">{tr('Track in my account')}</Link>}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    )
  }

  return (
    <>
      <PageHeader art="monitor" eyebrow={tr("Can't find it?")} title={tr('Request any product')} text={tr("Send us a photo or the name of what you need and your budget. We'll find it and reply with photos and a price — usually the same day.")} />
      <form onSubmit={submit} className="container-x grid gap-8 py-12 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Reveal>
            <div className="card p-6 sm:p-8">
              <h2 className="text-xl font-bold text-navy-900">{tr('1. Show us what you want')}</h2>
              <p className="mt-1 text-sm text-slate-500">{tr('A screenshot, a photo of your old device, or a picture from the internet — up to {n} photos.', { n: MAX })}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {photos.map((p) => (
                  <div key={p.path} className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <img src={p.preview} alt="" className="h-full w-full object-cover" />
                    {p.uploading && <div className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>}
                    {p.error && <div className="absolute inset-x-0 bottom-0 bg-red-600 px-2 py-1 text-center text-[11px] font-semibold text-white">{p.error}</div>}
                    <button type="button" onClick={() => setPhotos((x) => x.filter((y) => y.path !== p.path))} aria-label={tr('Remove photo')} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-navy-950/80 text-white"><X className="h-4 w-4" /></button>
                  </div>
                ))}
                {photos.length < MAX && (
                  <label className="grid aspect-square cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-slate-300 bg-white text-slate-400 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-600">
                    <span className="flex flex-col items-center gap-1.5 text-xs font-semibold"><ImagePlus className="h-7 w-7" /> {tr('Add photo')}</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                  </label>
                )}
              </div>
              {ready.length > 0 && (
                <div className="mt-5 rounded-2xl bg-gradient-to-r from-brand-50 to-cyan-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><Sparkles className="h-4 w-4 text-brand-600" /> {tr('Let AI recognise the product in your photo')}</p>
                    <button type="button" onClick={identify} disabled={ai.busy} className="btn-primary !py-2 !text-xs">{ai.busy ? <><Loader2 className="h-4 w-4 animate-spin" /> {tr('Looking…')}</> : <><Sparkles className="h-4 w-4" /> {tr('Identify with AI')}</>}</button>
                  </div>
                  {ai.summary && <p className="mt-3 text-sm text-slate-700">{ai.summary}</p>}
                  {ai.err && <p className="mt-3 text-sm text-red-600">{ai.err}</p>}
                </div>
              )}
              <div className="mt-6 space-y-4">
                <div><label className="label" htmlFor="rq-item">{tr('What are you looking for?')}</label><input id="rq-item" className="input" placeholder={tr('e.g. HP EliteBook 840 G8, i7, 16 GB RAM')} value={f.item} onChange={upd('item')} maxLength={160} /></div>
                <div><label className="label" htmlFor="rq-details">{tr('Details (optional)')}</label><textarea id="rq-details" className="input min-h-28" placeholder={tr('Colour, storage, keyboard layout, how soon you need it…')} value={f.details} onChange={upd('details')} maxLength={2000} /></div>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <div className="card p-6 sm:p-8">
              <h2 className="text-xl font-bold text-navy-900">{tr('2. Your budget')}</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="rq-budget">{tr('Budget (RWF)')}</label>
                  <div className="relative"><input id="rq-budget" inputMode="numeric" className="input pr-16" placeholder="500,000" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value.replace(/[^\d,]/g, '') })} /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">{tr('RWF')}</span></div>
                </div>
                <div>
                  <span className="label">{tr('Condition')}</span>
                  <div className="flex flex-wrap gap-2">
                    {[['any', 'Any'], ['new', 'New'], ['refurbished', 'Refurbished'], ['used', 'Used']].map(([v, l]) => (
                      <button type="button" key={v} onClick={() => setF({ ...f, condition: v })} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${f.condition === v ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white hover:border-slate-400'}`}>{tr(l)}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
        <Reveal from="right">
          <div className="card h-fit space-y-4 p-6 sm:p-8 lg:sticky lg:top-36">
            <h2 className="text-xl font-bold text-navy-900">{tr('3. How do we reach you?')}</h2>
            <div><label className="label" htmlFor="rq-name">{tr('Full name *')}</label><input id="rq-name" required className="input" value={f.name} onChange={upd('name')} /></div>
            <div><label className="label" htmlFor="rq-phone">{tr('Phone / WhatsApp *')}</label><input id="rq-phone" type="tel" required className="input" placeholder="078 000 0000" value={f.phone} onChange={upd('phone')} /></div>
            <div><label className="label" htmlFor="rq-email">{tr('Email')}</label><input id="rq-email" type="email" className="input" value={f.email} onChange={upd('email')} /></div>
            <input tabIndex={-1} autoComplete="off" value={f.website} onChange={upd('website')} className="hidden" aria-hidden />
            {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{err}</p>}
            <button disabled={busy} className="btn-primary w-full !py-4 text-base">{busy ? 'Sending…' : <><Send className="h-4 w-4" /> {tr('Send request')}</>}</button>
            {!session && <p className="text-center text-xs text-slate-500"><Link to="/account" className="font-semibold text-brand-700">{tr('Sign in')}</Link> to track your requests.</p>}
            <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600"><Search className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {tr('We source any brand — HP, Lenovo, Dell, Apple, Acer, Samsung and more.')}</div>
          </div>
        </Reveal>
      </form>
    </>
  )
}
