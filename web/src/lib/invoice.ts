import { asset } from '../components/ui'
import { paymentLabel, verifyUrl } from './payment'

export type InvoiceData = {
  number: string
  invoiceNo?: string | null
  payment?: string | null
  date: string
  status?: string
  customer: { name: string; phone: string; email?: string | null; address?: string | null }
  fulfilment: 'pickup' | 'delivery'
  items: { name: string; qty: number; price: number }[]
  subtotal: number
  discount: number
  promo?: string | null
  total: number
  shop: { phone: string; email: string; address: string; whatsapp?: string }
  warranty?: string | null
}

const n = (v: number) => Math.round(v).toLocaleString('en-US')

async function logoPng(): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const img = new Image()
    img.src = asset('logo-full.webp')
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth; c.height = img.naturalHeight
    c.getContext('2d')!.drawImage(img, 0, 0)
    return { data: c.toDataURL('image/png'), w: c.width, h: c.height }
  } catch { return null }
}

/** Builds and downloads a branded PDF invoice. jsPDF is loaded only when someone asks for an invoice. */
export async function downloadInvoice(d: InvoiceData) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, M = 16
  const navy: [number, number, number] = [11, 31, 58], blue: [number, number, number] = [37, 99, 235], grey: [number, number, number] = [100, 116, 139]

  const logo = await logoPng()
  if (logo) { const h = 16; doc.addImage(logo.data, 'PNG', M, 12, (logo.w / logo.h) * h, h) }
  else { doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...navy).text('LOYAL TECH', M, 22) }

  doc.setFont('helvetica', 'bold').setFontSize(26).setTextColor(...navy).text('INVOICE', W - M, 21, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...grey)
  let hy = 28
  if (d.invoiceNo) { doc.setFont('helvetica', 'bold').setTextColor(...navy).text(`Invoice ID: ${d.invoiceNo}`, W - M, hy, { align: 'right' }); doc.setFont('helvetica', 'normal').setTextColor(...grey); hy += 5 }
  doc.text(`Order: ${d.number}`, W - M, hy, { align: 'right' }); hy += 5
  doc.text(`Date: ${new Date(d.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, W - M, hy, { align: 'right' }); hy += 5
  if (d.status) { doc.text(`Order status: ${d.status}`, W - M, hy, { align: 'right' }); hy += 5 }

  doc.setDrawColor(...blue).setLineWidth(0.8).line(M, hy + 1, W - M, hy + 1)

  // From / To
  let y = hy + 10
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(...grey).text('FROM', M, y).text('BILL TO', 110, y)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...navy)
  const from = ['Loyal Tech - Computer Solutions', d.shop.address, `Tel / WhatsApp: ${d.shop.phone}`, d.shop.email]
  from.forEach((t, i) => doc.text(doc.splitTextToSize(t, 85), M, y + 6 + i * 5))
  const to = [d.customer.name, d.customer.phone, d.customer.email || '', d.fulfilment === 'delivery' ? `Delivery: ${d.customer.address ?? ''}` : 'Pickup at the shop', `Payment: ${paymentLabel(d.payment)}`].filter(Boolean)
  let ty = y + 6
  to.forEach((t) => { const lines = doc.splitTextToSize(t, 84) as string[]; doc.text(lines, 110, ty); ty += lines.length * 5 })

  // Items table
  y = Math.max(y + 6 + from.length * 5, ty) + 8
  const header = () => {
    doc.setFillColor(...navy).rect(M, y, W - 2 * M, 9, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(255, 255, 255)
    doc.text('ITEM', M + 3, y + 6); doc.text('QTY', 128, y + 6, { align: 'right' }); doc.text('UNIT (RWF)', 160, y + 6, { align: 'right' }); doc.text('AMOUNT (RWF)', W - M - 3, y + 6, { align: 'right' })
    y += 9
  }
  header()
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...navy)
  d.items.forEach((it, i) => {
    const lines = doc.splitTextToSize(it.name, 90) as string[]
    const h = Math.max(8, lines.length * 5 + 3)
    if (y + h > 262) { doc.addPage(); y = 20; header(); doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...navy) }
    if (i % 2 === 1) doc.setFillColor(244, 247, 251).rect(M, y, W - 2 * M, h, 'F')
    doc.text(lines, M + 3, y + 5.5)
    doc.text(String(it.qty), 128, y + 5.5, { align: 'right' })
    doc.text(n(it.price), 160, y + 5.5, { align: 'right' })
    doc.text(n(it.price * it.qty), W - M - 3, y + 5.5, { align: 'right' })
    y += h
  })
  doc.setDrawColor(226, 232, 240).setLineWidth(0.3).line(M, y, W - M, y)

  // Totals
  if (y > 240) { doc.addPage(); y = 20 }
  y += 8
  const row = (label: string, value: string, bold = false, color = navy) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(bold ? 12 : 10).setTextColor(...color)
    doc.text(label, 108, y); doc.text(value, W - M - 3, y, { align: 'right' }); y += bold ? 8 : 6
  }
  row('Subtotal', `${n(d.subtotal)} RWF`)
  if (d.discount > 0) row(`Promo ${d.promo ?? ''}`.trim(), `- ${n(d.discount)} RWF`, false, [21, 128, 61])
  doc.setDrawColor(...blue).setLineWidth(0.5).line(106, y - 3, W - M, y - 3)
  y += 2
  row('TOTAL', `${n(d.total)} RWF`, true)

  // Notes
  y = Math.max(y + 8, 230)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...grey)
  const notes = [
    d.warranty ? `Warranty: ${d.warranty} (unless stated otherwise on the product). Keep this invoice as proof of purchase.` : 'Keep this invoice as proof of purchase.',
    'Prices are in Rwandan Francs (RWF). Payment is arranged with the shop on pickup, delivery or Mobile Money.',
  ]
  const qrY = y - 2
  notes.forEach((t) => { const l = doc.splitTextToSize(t, d.invoiceNo ? W - 2 * M - 38 : W - 2 * M) as string[]; doc.text(l, M, y); y += l.length * 4.5 })

  if (d.invoiceNo) {
    try {
      const QR = await import('qrcode')
      const png = await QR.toDataURL(verifyUrl(d.invoiceNo), { margin: 1, width: 300, errorCorrectionLevel: 'M' })
      doc.addImage(png, 'PNG', W - M - 28, qrY, 28, 28)
      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...grey).text('Scan to verify', W - M - 14, qrY + 31, { align: 'center' })
    } catch { /* the invoice is still valid without the QR code */ }
  }

  doc.setFillColor(...navy).rect(0, 284, W, 13, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(255, 255, 255).text('Thank you for choosing Loyal Tech', W / 2, 292, { align: 'center' })

  doc.save(`Invoice-${d.invoiceNo ?? d.number}.pdf`)
}
