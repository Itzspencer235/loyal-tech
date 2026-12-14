// In-memory stand-in for Supabase, used only by the demo build (VITE_DEMO=1).
// Lets the whole site and admin dashboard be clicked through without a backend.
/* eslint-disable @typescript-eslint/no-explicit-any */

const now = Date.now()
const ago = (h: number) => new Date(now - h * 3600_000).toISOString()

const categories = [
  ['Laptops', 'laptops'], ['Desktops & Monitors', 'desktops'], ['Phones & Tablets', 'phones'], ['Storage & Memory', 'storage'],
  ['Networking', 'networking'], ['Accessories', 'accessories'], ['TV & Streaming', 'tv-streaming'],
].map(([name, slug], i) => ({ id: i + 1, name, slug, icon: null, sort: i + 1 }))

const P = (id: number, name: string, slug: string, category_id: number, brand: string | null, description: string, specs: string, price: number, old_price: number | null, condition: string, stock: number, featured: boolean) =>
  ({ id, name, slug, category_id, brand, description, specs, price, old_price, condition, stock, featured, active: true, images: [] as string[], warranty: null as string | null, sale_ends_at: null as string | null, created_at: ago(id), updated_at: ago(id) })

const products = [
  P(1, 'Lenovo ThinkPad T14', 'lenovo-thinkpad-t14', 1, 'Lenovo', 'Business laptop built for reliability, with an excellent keyboard and long battery life.', 'Processor: Intel Core i5 11th Gen\nRAM: 16 GB\nStorage: 512 GB SSD\nDisplay: 14" Full HD\nOS: Windows 11 Pro', 650000, 720000, 'refurbished', 4, true),
  P(2, 'HP ProBook 450 G8', 'hp-probook-450-g8', 1, 'HP', 'Slim 15.6" laptop for office, school and everyday work.', 'Processor: Intel Core i5 11th Gen\nRAM: 8 GB\nStorage: 256 GB SSD\nDisplay: 15.6" Full HD\nOS: Windows 11', 580000, null, 'refurbished', 3, true),
  P(3, 'HP EliteBook 840 G5', 'hp-elitebook-840-g5', 1, 'HP', 'Premium aluminium business laptop, light and durable.', 'Processor: Intel Core i7 8th Gen\nRAM: 16 GB\nStorage: 512 GB SSD\nDisplay: 14" Full HD', 520000, null, 'used', 2, false),
  P(4, 'Lexar NS100 SSD 512GB', 'lexar-ns100-512gb', 4, 'Lexar', '2.5" SATA SSD — make an old laptop up to 10x faster.', 'Capacity: 512 GB\nInterface: SATA III\nRead speed: up to 550 MB/s', 55000, null, 'new', 20, true),
  P(5, 'SanDisk Ultra Flash Drive 64GB', 'sandisk-ultra-64gb', 4, 'SanDisk', 'Fast and reliable USB 3.0 flash drive.', 'Capacity: 64 GB\nInterface: USB 3.0', 12000, null, 'new', 30, false),
  P(6, 'LB-Link 4G LTE Router', 'lb-link-4g-lte-router', 5, 'LB-Link', 'Insert a SIM card and share fast 4G internet with all your devices.', 'Wi-Fi: 300 Mbps\nSIM: 4G LTE slot\nAntennas: 4 external', 45000, null, 'new', 10, true),
  P(7, 'Xiaomi Mi TV Stick', 'xiaomi-mi-tv-stick', 7, 'Xiaomi', 'Turn any TV with HDMI into a smart TV — YouTube, Netflix and more.', 'OS: Android TV\nResolution: Full HD 1080p\nChromecast built in', 40000, null, 'new', 8, false),
  P(8, 'Wireless Mouse', 'wireless-mouse', 6, 'HP', 'Comfortable wireless mouse with USB receiver.', 'Connection: 2.4 GHz wireless\nSensor: 1600 DPI', 8000, null, 'new', 50, false),
  P(9, 'Laptop Charger (Universal)', 'laptop-charger-universal', 6, null, 'Replacement chargers for HP, Lenovo, Dell and more — ask for your model.', 'Multiple tips available', 20000, null, 'new', 15, false),
  P(10, 'Dell 24" Monitor', 'dell-24-monitor', 2, 'Dell', 'Full HD 24-inch monitor for work and entertainment.', 'Display: 24" Full HD IPS\nPorts: HDMI + VGA', 150000, null, 'used', 1, false),
]
// One product on a flash sale so the countdown can be seen in the demo.
products[3].price = 45000; products[3].old_price = 55000; products[3].sale_ends_at = new Date(now + 26 * 3600_000).toISOString()
products[0].warranty = '6 months shop warranty'

const orders: any[] = [
  { id: 'o2', user_id: 'demo-user', order_number: 'LT-1002', invoice_no: 'INV-2026-00002-K7QX', payment_method: 'momo_mtn', customer_name: 'Sample customer A', phone: '0788 000 001', email: null, fulfilment: 'delivery', address: 'Kicukiro, near the market', notes: null, total: 710000, subtotal: 710000, discount: 0, promo_code: null, status: 'new', created_at: ago(2) },
  { id: 'o1', order_number: 'LT-1001', invoice_no: 'INV-2026-00001-GMGW', payment_method: 'cash', customer_name: 'Sample customer B', phone: '0788 000 002', email: null, fulfilment: 'pickup', address: null, notes: 'Will come on Saturday', total: 45000, subtotal: 45000, discount: 0, promo_code: null, status: 'completed', created_at: ago(30) },
]
const order_items: any[] = [
  { id: 1, order_id: 'o2', product_id: 1, name: 'Lenovo ThinkPad T14', price: 650000, qty: 1 },
  { id: 2, order_id: 'o2', product_id: 4, name: 'Lexar NS100 SSD 512GB', price: 55000, qty: 1 },
  { id: 3, order_id: 'o2', product_id: 9, name: 'Wireless Mouse', price: 5000, qty: 1 },
  { id: 4, order_id: 'o1', product_id: 6, name: 'LB-Link 4G LTE Router', price: 45000, qty: 1 },
]
const reviews: any[] = [
  { id: 1, product_id: 4, name: 'Sample reviewer', rating: 5, comment: 'Demo review waiting for approval — this is how new reviews appear in the dashboard.', approved: false, created_at: ago(5) },
]
const contact_messages: any[] = [
  { id: 1, name: 'Sample visitor', phone: '0788 000 003', email: null, subject: 'Repair request', message: 'Demo message: my laptop screen is cracked, how much to replace it?', handled: false, created_at: ago(1) },
]
const profiles: any[] = [{ id: 'demo-user', full_name: 'Demo customer', phone: '0788 000 009', email: 'demo@loyaltech.rw' }]
const product_requests: any[] = [
  { id: 'r1', request_number: 'RQ-20417', user_id: 'demo-user', name: 'Sample customer C', phone: '0788 000 004', email: null, item: 'MacBook Air M2, 8 GB / 256 GB', details: 'Demo request: silver or space grey, for university.', budget: 1100000, condition: 'refurbished', photos: [], ai_summary: null, status: 'new', quote_price: null, admin_note: null, created_at: ago(3) },
]
const settings = [{
  id: 1, whatsapp: '250783566715', phone: '0783 566 715', email: 'kwizerayvesmelody@gmail.com', address: 'Behind BK Headquarters, Kigali, Rwanda',
  hours: 'Mon – Sat: 8:00 – 20:00 · Sun: 10:00 – 18:00', instagram: 'loyal_technology___', announcement: 'Demo preview with sample products · Delivery available across Kigali',
  enable_filters: true, enable_compare: true, default_warranty: '3 months shop warranty', low_stock_threshold: 2,
}]
const promo_codes: any[] = [{ id: 1, code: 'WELCOME10', kind: 'percent', value: 10, min_total: 0, max_uses: null, used_count: 0, expires_at: null, active: true, created_at: ago(10) }]
const order_events: any[] = []

const tables: Record<string, any[]> = { categories, products, orders, order_items, reviews, contact_messages, settings, profiles, product_requests, promo_codes, order_events }
let seq = 100

function withRelations(table: string, row: any) {
  if (table === 'products') {
    const c = categories.find((x) => x.id === row.category_id)
    return { ...row, categories: c ? { name: c.name, slug: c.slug } : null }
  }
  if (table === 'orders') return { ...row, order_items: order_items.filter((i) => i.order_id === row.id) }
  if (table === 'reviews') {
    const p = products.find((x) => x.id === row.product_id)
    return { ...row, products: p ? { name: p.name, slug: p.slug } : null }
  }
  return { ...row }
}

function ratingsView() {
  const map = new Map<number, number[]>()
  for (const r of reviews) if (r.approved) map.set(r.product_id, [...(map.get(r.product_id) ?? []), r.rating])
  return [...map].map(([product_id, rs]) => ({ product_id, avg_rating: Math.round((rs.reduce((a, b) => a + b, 0) / rs.length) * 10) / 10, review_count: rs.length }))
}

class Query implements PromiseLike<any> {
  private filters: ((r: any) => boolean)[] = []
  private sorts: [string, boolean][] = []
  private max = Infinity
  private mode: 'select' | 'insert' | 'update' | 'delete' = 'select'
  private payload: any
  private singleMode: 'one' | 'maybe' | null = null
  private head = false
  private countOpt = false
  private table: string
  constructor(table: string) { this.table = table }
  select(_cols?: string, opts?: { count?: string; head?: boolean }) { if (opts?.head) this.head = true; if (opts?.count) this.countOpt = true; return this }
  insert(v: any) { this.mode = 'insert'; this.payload = v; return this }
  update(v: any) { this.mode = 'update'; this.payload = v; return this }
  upsert(v: any) { const rows = tables[this.table] ?? []; const ex = rows.find((r) => r.id === v.id); if (ex) Object.assign(ex, v); else rows.push({ ...v }); this.mode = 'select'; this.filters.push(() => false); return this }
  delete() { this.mode = 'delete'; return this }
  eq(k: string, v: any) { this.filters.push((r) => r[k] === v); return this }
  neq(k: string, v: any) { this.filters.push((r) => r[k] !== v); return this }
  gte(k: string, v: any) { this.filters.push((r) => r[k] >= v); return this }
  gt(k: string, v: any) { this.filters.push((r) => r[k] > v); return this }
  lt(k: string, v: any) { this.filters.push((r) => r[k] < v); return this }
  lte(k: string, v: any) { this.filters.push((r) => r[k] <= v); return this }
  in(k: string, v: any[]) { this.filters.push((r) => v.includes(r[k])); return this }
  like(k: string, v: string) { const re = new RegExp('^' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$'); this.filters.push((r) => re.test(r[k])); return this }
  order(k: string, o?: { ascending?: boolean }) { this.sorts.push([k, o?.ascending ?? true]); return this }
  limit(n: number) { this.max = n; return this }
  or(expr: string) {
    const terms = expr.split(',').map((t) => { const m = t.match(/^(\w+)\.ilike\.%(.*)%$/); return m ? { k: m[1], v: m[2].toLowerCase() } : null }).filter(Boolean) as { k: string; v: string }[]
    this.filters.push((r) => terms.some((t) => String(r[t.k] ?? '').toLowerCase().includes(t.v)))
    return this
  }
  maybeSingle() { this.singleMode = 'maybe'; return this }
  singleRow() { this.singleMode = 'one'; return this }
  run() {
    if (this.table === 'product_ratings') return { data: ratingsView(), error: null }
    const rows = tables[this.table] ?? []
    if (this.mode === 'insert') {
      const items = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((v: any) => ({ id: ++seq, created_at: new Date().toISOString(), images: [], approved: false, handled: false, ...v }))
      rows.unshift(...items)
      return { data: items[0], error: null }
    }
    const hit = rows.filter((r) => this.filters.every((f) => f(r)))
    if (this.mode === 'update') { hit.forEach((r) => Object.assign(r, this.payload)); return { data: null, error: null } }
    if (this.mode === 'delete') { tables[this.table] = rows.filter((r) => !hit.includes(r)); return { data: null, error: null } }
    let out = hit.map((r) => withRelations(this.table, r))
    for (const [k, asc] of [...this.sorts].reverse()) out = [...out].sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (asc ? 1 : -1))
    out = out.slice(0, this.max)
    if (this.head) return { data: null, count: out.length, error: null }
    if (this.singleMode) return { data: out[0] ?? null, error: null }
    return { data: out, count: this.countOpt ? out.length : undefined, error: null }
  }
  then<A, B>(ok?: ((v: any) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    return new Promise((r) => setTimeout(r, 120)).then(() => this.run()).then(ok, bad)
  }
}
// supabase-js uses .single(); keep the class method name free of the `single` field.
;(Query.prototype as any).single = Query.prototype.singleRow

const blobs: Record<string, string> = {}
const session = { user: { id: 'demo-user', email: 'demo@loyaltech.rw' }, access_token: 'demo' }

export const demoClient: any = {
  from: (t: string) => new Query(t),
  rpc: async () => ({ data: true, error: null }),
  auth: {
    getSession: async () => ({ data: { session } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }),
    signInWithOtp: async () => ({ error: null }),
    signInWithPassword: async () => ({ error: null }),
    signInWithOAuth: async () => ({ error: { message: 'Demo' } }),
    verifyOtp: async () => ({ error: null }),
  },
  storage: {
    from: () => ({
      upload: async (path: string, file: File) => { blobs[path] = URL.createObjectURL(file); return { error: null } },
      getPublicUrl: (path: string) => ({ data: { publicUrl: blobs[path] ?? '' } }),
      createSignedUrl: async (path: string) => ({ data: { signedUrl: blobs[path] ?? '' }, error: null }),
    }),
  },
  functions: {
    invoke: async (_name: string, { body }: { body: any }) => {
      await new Promise((r) => setTimeout(r, 400))
      if (body.action === 'describe_product') {
        await new Promise((r) => setTimeout(r, 900))
        const n = String(body.notes || body.name || '').toLowerCase()
        const ram = n.match(/(\d+)\s*gb\s*ram|(\d+)\s*gb(?!\s*ssd)/)
        const ssd = n.match(/(\d+)\s*(gb|tb)\s*ssd/)
        const cpu = n.match(/i([3579])\s*(\d+)(th|nd|rd|st)?\s*gen/)
        const specs = [cpu && `Processor: Intel Core i${cpu[1]} (${cpu[2]}th generation)`, ram && `RAM: ${ram[1] || ram[2]} GB`, ssd && `Storage: ${ssd[1]} ${ssd[2].toUpperCase()} SSD`, n.includes('scratch') && 'Condition: Light cosmetic marks'].filter(Boolean)
        return { data: {
          name: body.name || 'Laptop — demo listing',
          brand: body.brand || (n.includes('hp') ? 'HP' : n.includes('lenovo') ? 'Lenovo' : n.includes('dell') ? 'Dell' : ''),
          category: 'laptops', condition: n.includes('new') ? 'new' : 'used',
          description: 'Demo preview: on the live site Gemini reads your photos and notes and writes a clear, accurate description here — what the device is, who it suits, and any visible wear.',
          specs: specs.join('\n'),
          verify: ['Demo preview — the live AI lists anything it could not confirm from the photos, such as battery health or the exact processor model.'],
        }, error: null }
      }
      if (body.action === 'identify') return { data: { item: 'Laptop (demo reading)', category: 'laptop', details: 'Demo preview: on the live site Gemini reads the photo and fills in the brand, model and visible specs.' }, error: null }
      const fail = (m: string) => ({ data: null, error: { context: { json: async () => ({ error: m }) } } })
      if (body.action === 'request') {
        const request_number = `RQ-${Math.floor(10000 + Math.random() * 90000)}`
        product_requests.unshift({ id: 'r' + ++seq, request_number, user_id: 'demo-user', name: body.name, phone: body.phone, email: body.email || null, item: body.item || 'See photo', details: body.details || null, budget: Number(body.budget) || null, condition: body.condition, photos: body.photos ?? [], ai_summary: body.ai_summary || null, status: 'new', quote_price: null, admin_note: null, created_at: new Date().toISOString() })
        return { data: { ok: true, request_number }, error: null }
      }
      if (body.action === 'track_request') {
        const r = product_requests.find((x: any) => x.request_number === String(body.request_number).toUpperCase())
        const d = (v: string) => v.replace(/\D/g, '').slice(-9)
        if (!r || d(r.phone) !== d(String(body.phone))) return fail('We could not find a request with those details.')
        return { data: { request: r, shop: { phone: settings[0].phone, whatsapp: settings[0].whatsapp, email: settings[0].email, address: settings[0].address } }, error: null }
      }
      if (body.action === 'request_status') { const r = product_requests.find((x: any) => x.id === body.request_id); if (r) { if (body.status) r.status = body.status; if (body.quote_price !== undefined) r.quote_price = body.quote_price } return { data: { ok: true, emailed: false, hasEmail: false }, error: null } }
      if (body.action === 'email_test') return { data: { ok: true, to: settings[0].email, reason: '' }, error: null }
      if (body.action === 'assistant') {
        const q = String(body.messages[body.messages.length - 1].text).toLowerCase()
        const budget = Number((q.match(/(\d[\d,. ]{2,})/)?.[1] ?? '').replace(/[^\d]/g, '')) || Infinity
        const want = q.includes('screen') && q.includes('repair') ? 'repair' : q.match(/internet|wifi|wi-fi|router|cable/) ? 'networking' : q.match(/slow|upgrade|ssd|storage/) ? 'storage' : q.match(/mouse|keyboard|charger/) ? 'accessories' : q.match(/monitor|screen/) ? 'desktops' : q.match(/tv/) ? 'tv-streaming' : 'laptops'
        if (want === 'repair') return { data: { reply: 'Yes — we repair and replace screens for all major laptop brands. Send us the model on WhatsApp or book on the Repairs page for a quote. (Demo answer — the live site uses Gemini.)', product_ids: [] }, error: null }
        const cat = categories.find((c) => c.slug === want)
        const fits = products.filter((p) => p.category_id === cat?.id && p.price <= budget && p.stock > 0).sort((a, b) => a.price - b.price).slice(0, 3)
        const reply = fits.length
          ? `Here ${fits.length === 1 ? 'is a good option' : 'are good options'} from our shop${budget !== Infinity ? ` within ${budget.toLocaleString('en-US')} RWF` : ''}. Tap one to see details, or ask on WhatsApp. (Demo answer — the live site uses Gemini.)`
          : 'Nothing in stock matches that yet — send us a request with a photo and your budget and we will find it. (Demo answer — the live site uses Gemini.)'
        return { data: { reply, product_ids: fits.map((p) => p.id) }, error: null }
      }
      const eff = (p: any) => (p.sale_ends_at && new Date(p.sale_ends_at).getTime() <= Date.now() && p.old_price ? p.old_price : p.price)
      const promoFor = (code: string, items: any[]) => {
        const c = promo_codes.find((x) => x.code === String(code || '').trim().toUpperCase())
        const sub = items.reduce((t: number, i: any) => t + eff(products.find((x) => x.id === i.product_id)!) * i.qty, 0)
        if (!c || !c.active) return { error: 'This code is not valid.' }
        if (sub < c.min_total) return { error: `This code needs an order of at least ${c.min_total.toLocaleString('en-US')} RWF.` }
        return { code: c.code, discount: Math.min(sub, c.kind === 'percent' ? Math.round((sub * c.value) / 100) : c.value), subtotal: sub }
      }
      if (body.action === 'check_promo') { const r: any = promoFor(body.code, body.items ?? []); return r.error ? fail(r.error) : { data: r, error: null } }
      if (body.action === 'track_order') {
        const o = orders.find((x) => x.order_number === String(body.order_number).toUpperCase())
        const d = (v: string) => v.replace(/\D/g, '').slice(-9)
        if (!o || d(o.phone) !== d(String(body.phone))) return fail('We could not find an order with that number and phone.')
        return { data: { order: { ...o, order_items: order_items.filter((i) => i.order_id === o.id) }, events: [{ status: 'new', note: null, created_at: o.created_at }], shop: { phone: settings[0].phone, whatsapp: settings[0].whatsapp, email: settings[0].email, address: settings[0].address } }, error: null }
      }
      if (body.action === 'verify_invoice') {
        const o = orders.find((x: any) => x.invoice_no === String(body.invoice_no).trim().toUpperCase())
        if (!o) return { data: { valid: false }, error: null }
        const its = order_items.filter((i: any) => i.order_id === o.id)
        return { data: { valid: true, invoice_no: o.invoice_no, date: o.created_at, total: o.total, status: o.status, payment_method: o.payment_method, items: its.reduce((n: number, i: any) => n + i.qty, 0), shop: { name: 'Loyal Tech', phone: settings[0].phone } }, error: null }
      }
      if (body.action === 'order_status') { const o = orders.find((x) => x.id === body.order_id); if (o) o.status = body.status; return { data: { ok: true, emailed: false }, error: null } }
      if (body.action === 'contact') { contact_messages.unshift({ id: ++seq, ...body, handled: false, created_at: new Date().toISOString() }); return { data: { ok: true }, error: null } }
      const lines = body.items.map((i: any) => { const p = products.find((x) => x.id === i.product_id)!; return { product_id: p.id, name: p.name, price: eff(p), qty: i.qty } })
      const subtotal = lines.reduce((s: number, l: any) => s + l.price * l.qty, 0)
      const pr: any = body.promo_code ? promoFor(body.promo_code, body.items) : null
      const discount = pr && !pr.error ? pr.discount : 0
      const total = subtotal - discount
      const id = 'o' + ++seq
      const order_number = `LT-${1000 + orders.length + 1}`
      const invoice_no = `INV-2026-${String(orders.length + 1).padStart(5, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
      orders.unshift({ id, user_id: 'demo-user', order_number, invoice_no, payment_method: body.customer.payment_method || 'cash', customer_name: body.customer.name, phone: body.customer.phone, email: body.customer.email || null, fulfilment: body.customer.fulfilment, address: body.customer.address || null, notes: body.customer.notes || null, total, subtotal, discount, promo_code: discount ? pr.code : null, status: 'new', created_at: new Date().toISOString() })
      lines.forEach((l: any) => order_items.push({ id: ++seq, order_id: id, ...l }))
      return { data: { order_number, invoice_no, payment_method: body.customer.payment_method || 'cash', total, subtotal, discount, promo_code: discount ? pr.code : null, items: lines }, error: null }
    },
  },
}
