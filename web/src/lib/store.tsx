import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useT } from './i18n'
import { pricing } from './pricing'
import { supabase, type Category, type Product, type Profile, type Settings } from './supabase'

export type CartItem = { id: number; name: string; slug: string; price: number; image: string | null; qty: number; stock: number }
export type WishItem = { id: number; name: string; slug: string; price: number; image: string | null }

const DEFAULT_SETTINGS: Settings = {
  whatsapp: '250783566715',
  phone: '0783 566 715',
  email: 'kwizerayvesmelody@gmail.com',
  address: 'Behind BK Headquarters, Kigali, Rwanda',
  hours: 'Mon – Sat: 8:00 – 20:00 · Sun: 10:00 – 18:00',
  instagram: 'loyal_technology___',
  announcement: '',
  enable_filters: true,
  enable_compare: true,
  default_warranty: '3 months shop warranty',
  low_stock_threshold: 2,
}

type Store = {
  session: Session | null
  profile: Profile | null
  isAdmin: boolean
  refreshProfile: () => Promise<void>
  settings: Settings
  categories: Category[]
  cart: CartItem[]
  wishlist: WishItem[]
  addToCart: (p: Product, qty?: number) => void
  setQty: (id: number, qty: number) => void
  removeFromCart: (id: number) => void
  clearCart: () => void
  toggleWish: (p: Product) => void
  inWishlist: (id: number) => boolean
  compare: Product[]
  toggleCompare: (p: Product) => void
  inCompare: (id: number) => boolean
  clearCompare: () => void
  promoCode: string
  setPromoCode: (c: string) => void
  cartCount: number
  cartTotal: number
  toast: string | null
  notify: (msg: string) => void
}

const Ctx = createContext<Store | null>(null)

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
function save(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage unavailable */ }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const tr = useT()
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [categories, setCategories] = useState<Category[]>([])
  const [cart, setCart] = useState<CartItem[]>(() => load('lt_cart', []))
  const [wishlist, setWishlist] = useState<WishItem[]>(() => load('lt_wish', []))
  const [compare, setCompare] = useState<Product[]>(() => load('lt_compare', []))
  const [promoCode, setPromoCode] = useState<string>(() => load('lt_promo', ''))
  const [toast, setToast] = useState<string | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  const refreshProfile = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession()
    const uid = s.session?.user?.id
    if (!uid) { setProfile(null); setIsAdmin(false); return }
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(Boolean(data)))
    const { data } = await supabase.from('profiles').select('id,full_name,phone,email').eq('id', uid).maybeSingle()
    setProfile((data as Profile) ?? { id: uid, full_name: null, phone: null, email: s.session?.user?.email ?? null })
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); refreshProfile() })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); refreshProfile() })
    return () => data.subscription.unsubscribe()
  }, [refreshProfile])

  useEffect(() => {
    supabase.from('settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => data && setSettings({ ...DEFAULT_SETTINGS, ...(data as Settings) }))
    supabase.from('categories').select('*').order('sort').then(({ data }) => data && setCategories(data as Category[]))
  }, [])
  useEffect(() => { save('lt_cart', cart) }, [cart])
  useEffect(() => { save('lt_wish', wishlist) }, [wishlist])
  useEffect(() => { save('lt_compare', compare) }, [compare])
  useEffect(() => { save('lt_promo', promoCode) }, [promoCode])

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout((notify as unknown as { t?: number }).t)
    ;(notify as unknown as { t?: number }).t = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const addToCart = useCallback((p: Product, qty = 1) => {
    setCart((c) => {
      const found = c.find((i) => i.id === p.id)
      if (found) return c.map((i) => (i.id === p.id ? { ...i, qty: Math.min(i.qty + qty, p.stock) } : i))
      return [...c, { id: p.id, name: p.name, slug: p.slug, price: pricing(p).price, image: p.images[0] ?? null, qty: Math.min(qty, p.stock), stock: p.stock }]
    })
    notify(tr('{name} added to cart', { name: p.name }))
  }, [notify, tr])

  const value = useMemo<Store>(() => ({
    session,
    profile,
    isAdmin,
    refreshProfile,
    settings,
    categories,
    cart,
    wishlist,
    addToCart,
    setQty: (id, qty) => setCart((c) => c.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(qty, i.stock)) } : i))),
    removeFromCart: (id) => setCart((c) => c.filter((i) => i.id !== id)),
    clearCart: () => setCart([]),
    toggleWish: (p) => {
      const exists = wishlist.some((w) => w.id === p.id)
      setWishlist((w) => (exists ? w.filter((x) => x.id !== p.id) : [...w, { id: p.id, name: p.name, slug: p.slug, price: pricing(p).price, image: p.images[0] ?? null }]))
      notify(exists ? tr('Removed from wishlist') : tr('Saved to wishlist'))
    },
    inWishlist: (id) => wishlist.some((w) => w.id === id),
    compare,
    toggleCompare: (p) => {
      if (compare.some((c) => c.id === p.id)) { setCompare((c) => c.filter((x) => x.id !== p.id)); return }
      if (compare.length >= 3) { notify(tr('You can compare up to 3 products')); return }
      setCompare((c) => [...c, p])
    },
    inCompare: (id) => compare.some((c) => c.id === id),
    clearCompare: () => setCompare([]),
    promoCode,
    setPromoCode,
    cartCount: cart.reduce((s, i) => s + i.qty, 0),
    cartTotal: cart.reduce((s, i) => s + i.qty * i.price, 0),
    toast,
    notify,
  }), [session, profile, isAdmin, refreshProfile, settings, categories, cart, wishlist, compare, promoCode, addToCart, toast, notify, tr])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
