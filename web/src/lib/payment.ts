export const PAYMENT_METHODS = [
  { id: 'cash', label: 'Cash (pay on pickup / delivery)' },
  { id: 'momo_mtn', label: 'MTN Mobile Money' },
  { id: 'momo_airtel', label: 'Airtel Money' },
  { id: 'card', label: 'Card' },
  { id: 'bank', label: 'Bank transfer' },
] as const
export type PaymentId = (typeof PAYMENT_METHODS)[number]['id']
export const paymentLabel = (id?: string | null) => PAYMENT_METHODS.find((m) => m.id === id)?.label ?? 'Cash (pay on pickup / delivery)'
export const verifyUrl = (invoiceNo: string) => `${window.location.origin}/verify?inv=${encodeURIComponent(invoiceNo)}`
