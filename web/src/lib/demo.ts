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
  ({ id, name, slug, category_id, brand, description, specs, price, old_price, condition, stock, featured, active: true, images: [] as string[], created_at: ago(id), updated_at: ago(id) })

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

const orders: any[] = [
  { id: 'o2', order_number: 'LT-1002', customer_name: 'Sample customer A', phone: '0788 000 001', email: null, fulfilment: 'delivery', address: 'Kicukiro, near the market', notes: null, total: 710000, status: 'new', created_at: ago(2) },
  { id: 'o1', order_number: 'LT-1001', customer_name: 'Sample customer B', phone: '0788 000 002', email: null, fulfilment: 'pickup', address: null, notes: 'Will come on Saturday', total: 45000, status: 'completed', created_at: ago(30) },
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
const settings = [{
  id: 1, whatsapp: '250783566715', phone: '0783 566 715', email: 'kwizerayvesmelody@gmail.com', address: 'Behind BK Headquarters, Kigali, Rwanda',
  hours: 'Mon – Sat: 8:00 – 20:00 · Sun: 10:00 – 18:00', instagram: 'loyal_technology___', announcement: 'Demo preview with sample products · Delivery available across Kigali',
}]

const tables: Record<string, any[]> = { categories, products, orders, order_items, reviews, contact_messages, settings }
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
  delete() { this.mode = 'delete'; return this }
  eq(k: string, v: any) { this.filters.push((r) => r[k] === v); return this }
  neq(k: string, v: any) { this.filters.push((r) => r[k] !== v); return this }
  lte(k: string, v: any) { this.filters.push((r) => r[k] <= v); return this }
  in(k: string, v: any[]) { this.filters.push((r) => v.includes(r[k])); return this }
  like(k: string, v: string) { const re = new RegExp('^' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$'); this.filters.push((r) => re.test(r[k])); return this }
  order(k: string, o?: { ascending?: boolean }) { this.sorts.push([k, o?.ascending ?? true]); return this }
  limit(n: number) { this.max = n; return this }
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
const session = { user: { email: 'demo@loyaltech.rw' } }

export const demoClient: any = {
  from: (t: string) => new Query(t),
  rpc: async () => ({ data: true, error: null }),
  auth: {
    getSession: async () => ({ data: { session } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }),
    signInWithOtp: async () => ({ error: null }),
    signInWithPassword: async () => ({ error: null }),
  },
  storage: {
    from: () => ({
      upload: async (path: string, file: File) => { blobs[path] = URL.createObjectURL(file); return { error: null } },
      getPublicUrl: (path: string) => ({ data: { publicUrl: blobs[path] ?? '' } }),
    }),
  },
  functions: {
    invoke: async (_name: string, { body }: { body: any }) => {
      await new Promise((r) => setTimeout(r, 400))
      if (body.action === 'contact') { contact_messages.unshift({ id: ++seq, ...body, handled: false, created_at: new Date().toISOString() }); return { data: { ok: true }, error: null } }
      const lines = body.items.map((i: any) => { const p = products.find((x) => x.id === i.product_id)!; return { product_id: p.id, name: p.name, price: p.price, qty: i.qty } })
      const total = lines.reduce((s: number, l: any) => s + l.price * l.qty, 0)
      const id = 'o' + ++seq
      const order_number = `LT-${1000 + orders.length + 1}`
      orders.unshift({ id, order_number, customer_name: body.customer.name, phone: body.customer.phone, email: body.customer.email || null, fulfilment: body.customer.fulfilment, address: body.customer.address || null, notes: body.customer.notes || null, total, status: 'new', created_at: new Date().toISOString() })
      lines.forEach((l: any) => order_items.push({ id: ++seq, order_id: id, ...l }))
      return { data: { order_number, total, items: lines }, error: null }
    },
  },
}
