import { useEffect, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { Link } from 'react-router-dom'
import { ArrowUp, Loader2, Sparkles, X } from 'lucide-react'
import { callStorefront, supabase, PRODUCT_SELECT, type Product } from '../lib/supabase'
import { rwf } from '../lib/format'
import { ProductImage } from './ui'

type Msg = { role: 'user' | 'assistant'; text: string; products?: Product[] }

const GREETING = "Hi! I'm Loyal Tech's AI assistant. Tell me what you need and your budget — I'll suggest products from our shop."
const SUGGESTIONS = ['A laptop for a student under 600,000 RWF', 'My laptop is slow — what upgrade helps?', 'Internet for my home without a cable', 'Do you repair broken screens?']

export default function Assistant() {
  const tr = useT()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', text: GREETING }])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  const ask = async (text: string) => {
    const t = text.trim()
    if (!t || busy) return
    const next: Msg[] = [...msgs, { role: 'user', text: t }]
    setMsgs(next); setQ(''); setBusy(true)
    try {
      const r = await callStorefront<{ reply: string; product_ids: number[] }>({ action: 'assistant', messages: next.map(({ role, text }) => ({ role, text })) })
      let products: Product[] = []
      if (r.product_ids?.length) {
        const { data } = await supabase.from('products').select(PRODUCT_SELECT).in('id', r.product_ids)
        products = r.product_ids.map((id) => (data as Product[] | null)?.find((p) => p.id === id)).filter(Boolean) as Product[]
      }
      setMsgs((m) => [...m, { role: 'assistant', text: r.reply, products }])
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', text: (e as Error).message }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? tr('Close AI assistant') : tr('Open AI assistant')}
        className="fixed bottom-24 right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-cyan-500 py-3.5 pl-4 pr-5 font-semibold text-white shadow-xl shadow-brand-600/40 transition hover:scale-105"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? tr('Close') : tr('Ask AI')}</span>
      </button>
      {open && (
        <div className="fixed bottom-40 right-3 z-50 flex h-[min(620px,calc(100svh-12rem))] w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-navy-900/30 sm:right-5">
          <div className="flex items-center gap-3 bg-navy-950 px-5 py-4 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400"><Sparkles className="h-5 w-5" /></span>
            <div className="flex-1"><p className="font-display font-semibold">{tr('Loyal Tech AI')}</p><p className="text-xs text-slate-400">{tr('Powered by Gemini · suggestions from our stock')}</p></div>
            <button onClick={() => setOpen(false)} aria-label={tr('Close')} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><X className="h-5 w-5" /></button>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-white text-slate-700 shadow-sm'}`}>{i === 0 && m.text === GREETING ? tr(GREETING) : m.text}</div>
                {m.products && m.products.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {m.products.map((p) => (
                      <Link key={p.id} to={`/product/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 transition hover:border-brand-400">
                        <div className="h-14 w-16 shrink-0 rounded-xl bg-slate-50 p-1"><ProductImage product={p} /></div>
                        <div className="min-w-0"><p className="truncate text-sm font-semibold text-navy-900">{p.name}</p><p className="text-sm font-bold text-brand-700">{rwf(p.price)}</p></div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="flex w-fit items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm"><Loader2 className="h-4 w-4 animate-spin" /> {tr('Thinking…')}</div>}
            {msgs.length === 1 && !busy && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(tr(s))} className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-brand-700 hover:bg-brand-50">{tr(s)}</button>)}
              </div>
            )}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(q) }} className="flex items-center gap-2 border-t border-slate-200 p-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Ask in English, Français or Kinyarwanda…')} className="input !rounded-full !py-2.5" maxLength={800} aria-label={tr('Message')} />
            <button disabled={busy || !q.trim()} aria-label={tr('Send')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-40"><ArrowUp className="h-5 w-5" /></button>
          </form>
        </div>
      )}
    </>
  )
}
