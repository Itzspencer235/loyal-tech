import type { Product } from './supabase'

/** Specs are stored as "Label: value" lines. These helpers read them for filters and the compare table. */
export function parseSpecs(text: string | null | undefined): [string, string][] {
  return (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(':')
    return i > 0 ? ([l.slice(0, i).trim(), l.slice(i + 1).trim()] as [string, string]) : (['', l] as [string, string])
  })
}

const find = (p: Product, ...labels: RegExp[]) => {
  const rows = parseSpecs(p.specs)
  for (const re of labels) { const hit = rows.find(([k]) => re.test(k)); if (hit) return hit[1] }
  return ''
}

export type Facets = { ram: string; storage: string; processor: string; screen: string }

export function facets(p: Product): Facets {
  const ramText = find(p, /^(ram|memory)$/i, /ram|memory/i) || (p.name.match(/(\d{1,3})\s?GB\s?RAM/i)?.[0] ?? '')
  let ram = (ramText.match(/(\d{1,3})\s?(GB|TB)/i)?.[0] ?? '').replace(/\s/g, '').toUpperCase()
  if (!ram) {
    // Names like "MacBook Air M2 8GB 256GB SSD": the smaller GB figure is the memory.
    const gb = [...p.name.matchAll(/\b(\d{1,4})\s?GB\b/gi)].map((m) => Number(m[1]))
    if (gb.length >= 2 && Math.min(...gb) <= 64) ram = `${Math.min(...gb)}GB`
  }

  const stText = find(p, /^storage$/i, /storage|ssd|hdd|disk|capacity/i) || (p.name.match(/(\d{2,4})\s?(GB|TB)\s?(SSD|HDD|NVME)/i)?.[0] ?? '')
  const st = stText.match(/(\d+(?:\.\d+)?)\s?(GB|TB)/i)
  const storage = st ? `${st[1]}${st[2].toUpperCase()}`.replace(/^1000GB$/, '1TB') : ''

  const cpuText = (find(p, /^(processor|cpu)$/i, /processor|cpu/i) || p.name).replace(/\((?:R|TM)\)|[®™]/gi, '')
  const cpu = cpuText.match(/(core\s?i[3579]|core\s?ultra\s?[3579]|ryzen\s?[3579]|celeron|pentium|athlon|m[1-4](?:\s?(?:pro|max))?|snapdragon|a\d{2}\b)/i)?.[0] ?? ''
  const processor = cpu.replace(/\s+/g, ' ').replace(/^core\s?/i, 'Core ').replace(/^ryzen\s?/i, 'Ryzen ').replace(/^(\w)/, (c) => c.toUpperCase()).trim()

  const scText = find(p, /^(display|screen)$/i, /display|screen/i) || p.name
  const sc = scText.match(/(\d{2}(?:\.\d)?)\s?(?:-?\s?inch|"|”|in\b)/i) ?? scText.match(/\b(1[0-9]|2[0-9]|3[0-9]|4[0-9])(?:\.\d)?\b(?=.*(?:fhd|hd|ips|led|oled|display))/i)
  const screen = sc ? `${parseFloat(sc[1])}"` : ''
  return { ram, storage, processor, screen }
}

const num = (s: string) => parseFloat(s) * (/TB/i.test(s) ? 1000 : 1)
export const sortBySize = (a: string, b: string) => num(a) - num(b)
