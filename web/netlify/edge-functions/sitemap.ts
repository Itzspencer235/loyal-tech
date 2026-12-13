// /sitemap.xml — lists every visible product so Google can find them.
import type { Config } from 'https://edge.netlify.com'
import { sitemapXml } from '../lib/seo.ts'

declare const Netlify: { env: { get(name: string): string | undefined } }
const SUPABASE_URL = Netlify.env.get('VITE_SUPABASE_URL') ?? 'https://uvpgufkerqylnypicukx.supabase.co'
const SUPABASE_KEY = Netlify.env.get('VITE_SUPABASE_PUBLISHABLE_KEY') ?? 'sb_publishable_YYtRXdqzyCoKPaYUqKDVqg_JXsdzIWy'

export default async (req: Request) => {
  const h = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
  const get = async <T>(p: string): Promise<T[]> => { try { const r = await fetch(`${SUPABASE_URL}/rest/v1/${p}`, { headers: h }); return r.ok ? await r.json() : [] } catch { return [] } }
  const [products, categories] = await Promise.all([
    get<{ slug: string; created_at: string }>('products?active=eq.true&select=slug,created_at&order=created_at.desc&limit=1000'),
    get<{ slug: string }>('categories?select=slug&order=sort'),
  ])
  return new Response(sitemapXml(new URL(req.url).origin, products, categories), {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600' },
  })
}
export const config: Config = { path: '/sitemap.xml' }
