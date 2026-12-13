// Gives the home page and every /product/<slug> page its own link preview (photo, name, price) and
// Google structured data. The site is a single-page app, so without this every shared link would
// show the same generic preview and Google would see no prices.
import type { Config, Context } from 'https://edge.netlify.com'
import { homePage, productPage, type SeoProduct } from '../lib/seo.ts'

declare const Netlify: { env: { get(name: string): string | undefined } }

// Public values (same as web/.env.example); Netlify env vars override them.
const SUPABASE_URL = Netlify.env.get('VITE_SUPABASE_URL') ?? 'https://uvpgufkerqylnypicukx.supabase.co'
const SUPABASE_KEY = Netlify.env.get('VITE_SUPABASE_PUBLISHABLE_KEY') ?? 'sb_publishable_YYtRXdqzyCoKPaYUqKDVqg_JXsdzIWy'
const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }

async function rest<T>(path: string): Promise<T | undefined> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers })
    return r.ok ? ((await r.json()) as T) : undefined
  } catch { return undefined }
}

export default async (req: Request, ctx: Context) => {
  const res = await ctx.next()
  if (!(res.headers.get('content-type') ?? '').includes('text/html')) return res
  const url = new URL(req.url)
  const origin = url.origin
  let html: string | undefined

  if (url.pathname === '/' || url.pathname === '') {
    const s = (await rest<{ phone: string; address: string; instagram: string; email: string }[]>('settings?id=eq.1&select=phone,address,instagram,email'))?.[0]
    html = homePage(await res.text(), origin, s)
  } else {
    const slug = decodeURIComponent(url.pathname.split('/')[2] ?? '')
    if (!slug) return res
    const p = (await rest<SeoProduct[]>(`products?slug=eq.${encodeURIComponent(slug)}&active=eq.true&select=name,slug,description,brand,price,old_price,sale_ends_at,stock,condition,images&limit=1`))?.[0]
    if (!p) return res
    html = productPage(await res.text(), p, origin)
  }
  const h = new Headers(res.headers)
  h.delete('content-length')
  h.set('cache-control', 'public, max-age=0, s-maxage=300, must-revalidate')
  return new Response(html, { status: res.status, headers: h })
}

export const config: Config = { path: ['/', '/product/*'] }
