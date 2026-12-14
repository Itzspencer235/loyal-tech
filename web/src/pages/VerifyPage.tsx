import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from 'lucide-react'
import { callStorefront } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { paymentLabel } from '../lib/payment'
import { rwf } from '../lib/format'
import { PageHeader } from '../components/ui'
import { useTitle } from '../lib/hooks'

type Result = { valid: boolean; invoice_no?: string; date?: string; total?: number; status?: string; payment_method?: string; items?: number; shop?: { name: string; phone: string } }

export default function VerifyPage() {
  const tr = useT()
  useTitle('Verify invoice')
  const [params] = useSearchParams()
  const [no, setNo] = useState(params.get('inv') ?? '')
  const [res, setRes] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const check = async (value: string) => {
    if (!value.trim()) return
    setBusy(true); setErr(''); setRes(null)
    try { setRes(await callStorefront<Result>({ action: 'verify_invoice', invoice_no: value })) }
    catch (e) { setErr((e as Error).message) }
    finally { setBusy(false) }
  }
  useEffect(() => { if (params.get('inv')) check(params.get('inv')!) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <PageHeader art="none" eyebrow={tr('Verify invoice')} title={tr('Is this invoice real?')} text={tr('Enter the invoice ID printed on your Loyal Tech invoice, or scan its QR code.')} />
      <div className="container-x max-w-xl py-10">
        <form onSubmit={(e) => { e.preventDefault(); check(no) }} className="flex gap-2">
          <input className="input font-mono" value={no} onChange={(e) => setNo(e.target.value)} placeholder="INV-2026-00001-ABCD" aria-label={tr('Invoice ID')} />
          <button className="btn-primary !px-6" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : tr('Check')}</button>
        </form>
        {err && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        {res?.valid && (
          <div className="mt-6 rounded-2xl border-2 border-green-200 bg-green-50 p-6">
            <p className="flex items-center gap-2 text-lg font-extrabold text-green-800"><CheckCircle2 className="h-6 w-6" /> {tr('Valid invoice')}</p>
            <p className="mt-1 text-sm text-green-900">{tr('This invoice was issued by Loyal Tech.')}</p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-600">{tr('Invoice ID')}</dt><dd className="font-mono font-bold">{res.invoice_no}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">{tr('Date')}</dt><dd className="font-bold">{new Date(res.date!).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">{tr('Items')}</dt><dd className="font-bold">{res.items}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">{tr('Total')}</dt><dd className="font-bold">{rwf(res.total!)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">{tr('Payment method')}</dt><dd className="font-bold">{tr(paymentLabel(res.payment_method))}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">{tr('Order status')}</dt><dd className="font-bold capitalize">{res.status}</dd></div>
            </dl>
          </div>
        )}
        {res && !res.valid && (
          <div className="mt-6 rounded-2xl border-2 border-red-200 bg-red-50 p-6 text-red-800">
            <p className="flex items-center gap-2 text-lg font-extrabold"><XCircle className="h-6 w-6" /> {tr('Invoice not found')}</p>
            <p className="mt-1 text-sm">{tr('We have no invoice with this ID. Check it carefully, or contact the shop if you think this is a mistake.')}</p>
          </div>
        )}
        <p className="mt-6 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4" /> {tr('For privacy, names and contact details are never shown here.')}</p>
      </div>
    </>
  )
}
