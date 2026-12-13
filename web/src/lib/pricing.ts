import type { Product } from './supabase'

/**
 * Flash sales: while `sale_ends_at` is in the future, `price` is the sale price and `old_price` the normal one.
 * Once the sale has ended the normal price (`old_price`) applies again automatically. The server uses the same rule.
 */
export function pricing(p: Pick<Product, 'price' | 'old_price' | 'sale_ends_at'>, now = Date.now()) {
  const ends = p.sale_ends_at ? new Date(p.sale_ends_at).getTime() : null
  const over = ends !== null && ends <= now && p.old_price != null
  const price = over ? (p.old_price as number) : p.price
  const old = over ? null : p.old_price && p.old_price > p.price ? p.old_price : null
  const flash = ends !== null && ends > now
  return { price, old, discount: old ? Math.round((1 - price / old) * 100) : 0, flash, endsAt: flash ? ends : null }
}
