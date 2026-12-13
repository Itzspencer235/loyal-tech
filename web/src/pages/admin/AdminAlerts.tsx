import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, BellRing, X } from 'lucide-react'
import { IS_DEMO, supabase } from '../../lib/supabase'
import { ADMIN } from '../../lib/adminPath'
import { rwf } from '../../lib/format'

type Alert = { id: number; title: string; body: string; url: string }

/** Registers the dashboard as an installable app (manifest, icons, service worker). Skipped in the demo. */
export function useAdminApp() {
  useEffect(() => {
    if (IS_DEMO) return
    const add = (tag: string, attrs: Record<string, string>) => { const el = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); el.dataset.adminApp = '1'; document.head.appendChild(el) }
    add('meta', { name: 'robots', content: 'noindex, nofollow' })
    const shopManifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]:not([data-admin-app])')
    const shopHref = shopManifest?.getAttribute('href') ?? null
    shopManifest?.setAttribute('href', '/admin.webmanifest')
    document.querySelectorAll('link[rel="apple-touch-icon"]').forEach((n) => n.remove())
    add('link', { rel: 'apple-touch-icon', href: '/admin-180.png' })
    add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
    add('meta', { name: 'mobile-web-app-capable', content: 'yes' })
    add('meta', { name: 'apple-mobile-web-app-title', content: 'LT Admin' })
    add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' })
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/admin-sw.js', { scope: ADMIN }).catch(() => {})
    return () => {
      document.head.querySelectorAll('[data-admin-app]').forEach((n) => n.remove())
      if (shopHref) shopManifest?.setAttribute('href', shopHref)
      add('link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' })
      document.head.querySelector('[data-admin-app]')?.removeAttribute('data-admin-app')
    }
  }, [])
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    ;[880, 1175].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination)
      const t = ctx.currentTime + i * 0.16
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      o.start(t); o.stop(t + 0.25)
    })
    setTimeout(() => ctx.close(), 800)
  } catch { /* sound is optional */ }
}

async function systemNotify(title: string, body: string, url: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  try {
    const reg = await navigator.serviceWorker?.getRegistration(ADMIN)
    if (reg) await reg.showNotification(title, { body, icon: '/admin-192.png', badge: '/admin-192.png', tag: url + title, data: { url } })
    else new Notification(title, { body, icon: '/admin-192.png' })
  } catch { /* ignore */ }
}

/** Live alerts for new orders, product requests and messages while the dashboard is open. */
export function useAdminAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  const unread = useRef(0)
  const seq = useRef(0)
  const baseTitle = useRef(document.title)

  const push = useCallback((title: string, body: string, url: string) => {
    const id = ++seq.current
    setAlerts((a) => [...a.slice(-3), { id, title, body, url }])
    setTimeout(() => setAlerts((a) => a.filter((x) => x.id !== id)), 12000)
    beep(); void systemNotify(title, body, url)
    if (document.hidden) { unread.current += 1; document.title = `(${unread.current}) ${baseTitle.current}` }
  }, [])

  useEffect(() => {
    if (IS_DEMO) return
    const clear = () => { if (!document.hidden) { unread.current = 0; document.title = baseTitle.current } }
    document.addEventListener('visibilitychange', clear)
    const ch = supabase.channel('admin-alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (p) => {
        const o = p.new as { order_number: string; customer_name: string; total: number }
        push(`New order ${o.order_number}`, `${o.customer_name} · ${rwf(o.total)}`, `${ADMIN}/orders`)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'product_requests' }, (p) => {
        const r = p.new as { name?: string; description?: string }
        push('New product request', r.name || r.description?.slice(0, 60) || 'A customer is looking for a product', `${ADMIN}/requests`)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_messages' }, (p) => {
        const m = p.new as { name?: string; message?: string }
        push(`Message from ${m.name ?? 'a customer'}`, (m.message ?? '').slice(0, 80), `${ADMIN}/messages`)
      })
      .subscribe()
    return () => { document.removeEventListener('visibilitychange', clear); void supabase.removeChannel(ch) }
  }, [push])

  const enable = async () => {
    if (typeof Notification === 'undefined') return
    const r = await Notification.requestPermission()
    setPerm(r)
    if (r === 'granted') push('Alerts are on', 'You will be told when a new order arrives.', ADMIN)
  }
  return { alerts, dismiss: (id: number) => setAlerts((a) => a.filter((x) => x.id !== id)), perm, enable }
}

export function AlertToasts({ alerts, dismiss, go }: { alerts: Alert[]; dismiss: (id: number) => void; go: (url: string) => void }) {
  if (!alerts.length) return null
  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-[70] space-y-2 sm:left-auto sm:right-4 sm:w-96">
      {alerts.map((a) => (
        <div key={a.id} className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-brand-200 bg-white p-4 shadow-xl">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-600 text-white"><BellRing className="h-4 w-4" /></span>
          <button className="min-w-0 flex-1 text-left" onClick={() => { go(a.url); dismiss(a.id) }}>
            <p className="font-bold text-navy-900">{a.title}</p><p className="truncate text-sm text-slate-600">{a.body}</p>
          </button>
          <button onClick={() => dismiss(a.id)} aria-label="Dismiss" className="text-slate-400"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  )
}

export function EnableAlerts({ perm, enable }: { perm: NotificationPermission | 'unsupported'; enable: () => void }) {
  if (IS_DEMO || perm === 'unsupported') return null
  if (perm === 'granted') return <p className="flex items-center gap-3 px-4 py-2 text-xs font-semibold text-green-400"><BellRing className="h-4 w-4" /> Order alerts on</p>
  if (perm === 'denied') return <p className="px-4 py-2 text-xs text-slate-500">Alerts are blocked in your browser settings.</p>
  return <button onClick={enable} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold hover:bg-white/5 hover:text-white"><Bell className="h-5 w-5" /> Enable order alerts</button>
}
