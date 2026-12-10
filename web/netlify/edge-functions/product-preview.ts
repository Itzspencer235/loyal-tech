// Gives each /product/<slug> page its own link preview (title, price, photo),
// so a product link sent on WhatsApp shows the product's picture.
// The site is a single-page app, so without this every link shows the same generic preview.
import type { Config, Context } from 'https://edge.netlify.com'

declare const Netlify: { env: { get(name: string): string | undefined } }

// Public values (same as web/.env.example); Netlify env vars override them.
const SUPABASE_URL = Netlify.env.get('VITE_SUPABASE_URL') ?? 'https://hcfntegbiyfzzvcndgft.supabase.co'
const SUPABASE_KEY = Netlify.env.get('VITE_SUPABASE_PUBLISHABLE_KEY') ?? 'sb_publishable_UxHxzKWp2MsNKXZTcY93nQ_xXp6yaHH'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const rwf = (n: number) => `${Math.round(n).toLocaleString('en-US')} RWF`

export default async (req: Request, ctx: Context) => {
  const res = await ctx.next()
  if (!(res.headers.get('content-type') ?? '').includes('text/html')) return res
  const slug = decodeURIComponent(new URL(req.url).pathname.split('/')[2] ?? '')
  if (!slug) return res

  let p: { name: string; description: string | null; price: number; images: string[] | null } | undefined
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}&active=eq.true&select=name,description,price,images&limit=1`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    })
    if (r.ok) p = (await r.json())[0]
  } catch { /* fall back to the generic preview */ }
  if (!p) return res

  const title = `${p.name} — ${rwf(p.price)} | Loyal Tech`
  const desc = (p.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 180) || 'Available at Loyal Tech, Kigali. Order online or on WhatsApp.'
  const img = p.images?.[0]
  const tags = [
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:type" content="product" />`,
    `<meta property="og:url" content="${esc(req.url)}" />`,
    img ? `<meta property="og:image" content="${esc(img)}" />` : '',
    `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}" />`,
  ].join('\n    ')

  const html = (await res.text())
    .replace(/<meta property="og:(title|description)"[^>]*>\s*/g, '')
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace('</head>', `    ${tags}\n  </head>`)
  const headers = new Headers(res.headers)
  headers.delete('content-length')
  return new Response(html, { status: res.status, headers })
}

export const config: Config = { path: '/product/*' }
