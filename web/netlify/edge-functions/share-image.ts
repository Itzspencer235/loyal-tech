import type { Config } from 'https://edge.netlify.com'

// Same-site copy of a product photo, so the admin's browser can attach it when sharing (no CORS problems).
const ok = (u: URL) => u.protocol === 'https:' && (u.hostname === 'res.cloudinary.com' || u.hostname.endsWith('.supabase.co'))

export default async (req: Request) => {
  const raw = new URL(req.url).searchParams.get('u') ?? ''
  let target: URL
  try { target = new URL(raw) } catch { return new Response('bad url', { status: 400 }) }
  if (!ok(target)) return new Response('not allowed', { status: 403 })
  const res = await fetch(target.toString())
  if (!res.ok) return new Response('not found', { status: 404 })
  return new Response(res.body, { headers: {
    'content-type': res.headers.get('content-type') ?? 'image/jpeg',
    'cache-control': 'private, max-age=600',
  } })
}
export const config: Config = { path: '/api/share-image' }
