export const rwf = (n: number) => `${Math.round(n).toLocaleString('en-US')} RWF`

export const waLink = (number: string, text: string) =>
  `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

/** Full link to a product page — WhatsApp turns it into a preview with the product photo. */
export const productUrl = (slug: string) => `${window.location.origin}/product/${encodeURIComponent(slug)}`

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-')

export const conditionLabel = { new: 'Brand new', used: 'Used – good', refurbished: 'Refurbished' } as const

export const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 30) { const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago` }
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Resize + compress Cloudinary images on the fly (WebP/AVIF, sized for the slot). Other URLs pass through. */
export const imgUrl = (url: string, width = 800) =>
  url.includes('res.cloudinary.com/') && url.includes('/image/upload/')
    ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
    : url
