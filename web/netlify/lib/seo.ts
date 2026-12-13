// Pure helpers for link previews, Google structured data, the sitemap and robots.txt.
// Kept free of Netlify-specific code so they can be tested with plain Node.

export type SeoProduct = {
  name: string; slug: string; description: string | null; brand: string | null
  price: number; old_price: number | null; sale_ends_at: string | null
  stock: number; condition: 'new' | 'used' | 'refurbished'; images: string[] | null
}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const rwf = (n: number) => `${Math.round(n).toLocaleString('en-US')} RWF`

/** Price customers pay right now: after a flash sale ends the normal ("old") price applies again. */
export function effectivePrice(p: Pick<SeoProduct, 'price' | 'old_price' | 'sale_ends_at'>, now = Date.now()) {
  const ends = p.sale_ends_at ? new Date(p.sale_ends_at).getTime() : null
  return ends !== null && ends <= now && p.old_price != null ? p.old_price : p.price
}

/** A 1200x630 JPEG for link previews (WhatsApp/Facebook do not reliably show WebP/HEIC). Non-Cloudinary photos are used as they are. */
export function previewImage(url: string | undefined | null, origin: string): string {
  if (!url) return `${origin}/og-default.jpg`
  if (url.includes('res.cloudinary.com/') && url.includes('/image/upload/')) return url.replace('/image/upload/', '/image/upload/c_pad,b_white,w_1200,h_630,f_jpg,q_auto/')
  return url.startsWith('http') ? url : `${origin}${url.startsWith('/') ? '' : '/'}${url}`
}

const strip = (html: string) => html
  .replace(/<meta (?:property="og:[a-z:_]+"|name="twitter:[a-z:_]+"|name="description")[^>]*>\s*/g, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '')

function inject(html: string, tags: string[], title?: string) {
  let out = strip(html)
  if (title) out = out.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  return out.replace('</head>', `    ${tags.filter(Boolean).join('\n    ')}\n  </head>`)
}

export function productPage(html: string, p: SeoProduct, origin: string, now = Date.now()): string {
  const price = effectivePrice(p, now)
  const url = `${origin}/product/${encodeURIComponent(p.slug)}`
  const title = `${p.name} — ${rwf(price)} | Loyal Tech`
  const desc = (p.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 180) || `${p.name} at Loyal Tech, Kigali. Order online or on WhatsApp.`
  const img = previewImage(p.images?.[0], origin)
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: desc, image: (p.images ?? []).slice(0, 4).map((i) => previewImage(i, origin)),
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    itemCondition: p.condition === 'new' ? 'https://schema.org/NewCondition' : p.condition === 'refurbished' ? 'https://schema.org/RefurbishedCondition' : 'https://schema.org/UsedCondition',
    offers: {
      '@type': 'Offer', url, priceCurrency: 'RWF', price: Math.round(price),
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      ...(p.sale_ends_at && new Date(p.sale_ends_at).getTime() > now ? { priceValidUntil: p.sale_ends_at.slice(0, 10) } : {}),
      seller: { '@type': 'Organization', name: 'Loyal Tech' },
    },
  }
  return inject(html, [
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:site_name" content="Loyal Tech" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:type" content="product" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="product:price:amount" content="${Math.round(price)}" />`,
    `<meta property="product:price:currency" content="RWF" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ], title)
}

export type SeoShop = { phone?: string; address?: string; instagram?: string; email?: string }

export function homePage(html: string, origin: string, shop: SeoShop = {}): string {
  const title = 'Loyal Tech — Laptops, computers & repair in Kigali, Rwanda'
  const desc = 'Genuine laptops, desktops, phones, accessories and computer repair in Kigali. Every major brand. Order online or on WhatsApp.'
  const ld = {
    '@context': 'https://schema.org', '@type': 'ComputerStore', name: 'Loyal Tech', url: origin, image: `${origin}/og-default.jpg`, logo: `${origin}/favicon.png`,
    ...(shop.phone ? { telephone: shop.phone } : {}), ...(shop.email ? { email: shop.email } : {}),
    address: { '@type': 'PostalAddress', streetAddress: shop.address || 'Behind BK Headquarters', addressLocality: 'Kigali', addressCountry: 'RW' },
    ...(shop.instagram ? { sameAs: [`https://instagram.com/${shop.instagram.replace(/^@/, '')}`] } : {}),
  }
  return inject(html, [
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(origin)}/" />`,
    `<meta property="og:site_name" content="Loyal Tech" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${esc(origin)}/" />`,
    `<meta property="og:image" content="${origin}/og-default.jpg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${origin}/og-default.jpg" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ], title)
}

export function sitemapXml(origin: string, products: { slug: string; created_at?: string }[], categories: { slug: string }[]): string {
  const u = (loc: string, extra = '') => `  <url><loc>${esc(loc)}</loc>${extra}</url>`
  const urls = [
    u(`${origin}/`), u(`${origin}/shop`), u(`${origin}/contact`), u(`${origin}/request`),
    ...categories.map((c) => u(`${origin}/shop?category=${encodeURIComponent(c.slug)}`)),
    ...products.map((p) => u(`${origin}/product/${encodeURIComponent(p.slug)}`, p.created_at ? `<lastmod>${p.created_at.slice(0, 10)}</lastmod>` : '')),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

export const robotsTxt = (origin: string) =>
  `User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /checkout\nDisallow: /account\nDisallow: /track\n\nSitemap: ${origin}/sitemap.xml\n`
