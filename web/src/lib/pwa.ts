import { useEffect, useState } from 'react'
import { IS_DEMO } from './supabase'

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: BIP | null = null
const listeners = new Set<() => void>()

/** Call once at start-up: registers the service worker and remembers the browser's install prompt. */
export function initPwa() {
  if (IS_DEMO || typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BIP; listeners.forEach((f) => f()) })
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()) })
  if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
  }
}

export const isStandalone = () => typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true)
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** 'prompt' = the browser can install now, 'ios' = show the Share → Add to Home Screen steps, null = nothing to offer. */
export function useInstall() {
  const [, tick] = useState(0)
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); return () => { listeners.delete(f) } }, [])
  if (IS_DEMO || isStandalone()) return { mode: null as null, install: async () => {} }
  const mode = deferred ? 'prompt' : isIos() ? 'ios' : null
  const install = async () => { if (!deferred) return; await deferred.prompt(); await deferred.userChoice; deferred = null; listeners.forEach((f) => f()) }
  return { mode: mode as 'prompt' | 'ios' | null, install }
}
