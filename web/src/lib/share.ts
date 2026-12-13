import type { Product, Settings } from './supabase'
import { conditionLabel, imgUrl, productUrl, rwf } from './format'
import { pricing } from './pricing'

/** The message that is pre-filled when sharing a product (the admin can edit it before sending). */
export function shareText(p: Product, s: Settings): string {
  const pr = pricing(p)
  const lines: string[] = [`*${p.name}*`]
  const meta = [p.brand, conditionLabel[p.condition]].filter(Boolean).join(' · ')
  if (meta) lines.push(meta)
  lines.push('')
  if (pr.flash && pr.endsAt) {
    lines.push(`FLASH SALE: *${rwf(pr.price)}*  (was ${rwf(pr.old ?? p.price)})`)
    lines.push(`Ends ${new Date(pr.endsAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`)
  } else {
    if (pr.old && pr.old > pr.price) lines.push(`Was ${rwf(pr.old)}`)
    lines.push(`Price: *${rwf(pr.price)}*`)
  }
  const specs = (p.specs ?? '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 5)
  if (specs.length) { lines.push(''); specs.forEach((x) => lines.push(`- ${x}`)) }
  lines.push('')
  lines.push(`Warranty: ${p.warranty || s.default_warranty}`)
  lines.push(p.stock > 0 ? (p.stock <= 3 ? `In stock (only ${p.stock} left)` : 'In stock') : 'Out of stock')
  lines.push('')
  lines.push(`Order here: ${productUrl(p.slug)}`)
  lines.push(`WhatsApp / call: ${s.phone}`)
  if (s.address) lines.push(`Visit us: ${s.address}`)
  return lines.join('\n')
}

/** Downloads a product photo as a JPEG File (needed to attach photos when sharing). */
export async function photoFile(url: string, name: string): Promise<File | null> {
  try {
    const u = imgUrl(url, 1080)
    // fetched through our own site first (always allowed); direct as a fallback
    let res = await fetch(`/api/share-image?u=${encodeURIComponent(u)}`).catch(() => null)
    if (!res || !res.ok || !(res.headers.get('content-type') ?? '').startsWith('image/')) res = await fetch(u, { mode: 'cors' })
    if (!res.ok) return null
    let blob = await res.blob()
    if (blob.type !== 'image/jpeg' && blob.type !== 'image/png') {
      const bmp = await createImageBitmap(blob)
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height
      const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0)
      blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('x'))), 'image/jpeg', 0.9))
    }
    return new File([blob], `${name}.${blob.type === 'image/png' ? 'png' : 'jpg'}`, { type: blob.type })
  } catch { return null }
}
