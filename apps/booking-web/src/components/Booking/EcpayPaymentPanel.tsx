import { useState } from 'react'
import { ApiError, Button, type Booking, type EcpayPaymentMethod, type Payment } from '@studio/shared'
import { useEcpayCheckout } from '../../hooks/useEcpayCheckout'
import { EcpayPaymentOptions } from './EcpayPaymentOptions'

interface Props {
  booking: Booking
  payment?: Payment
  initialMethod?: EcpayPaymentMethod
  notice?: string
  clientBackPath: string
}

export function EcpayPaymentPanel({
  booking,
  payment,
  initialMethod = 'Credit',
  notice,
  clientBackPath,
}: Props) {
  const [method, setMethod] = useState<EcpayPaymentMethod>(initialMethod)
  const [error, setError] = useState<string | null>(null)
  const checkout = useEcpayCheckout()

  async function pay() {
    if (!payment) return
    try {
      setError(null)
      const paymentUrl = await checkout.mutateAsync({ booking, payment, method, clientBackPath })
      window.location.assign(paymentUrl)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : '無法建立付款連結，請稍後再試。')
    }
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-6">
      <p className="text-xs uppercase tracking-[0.18em] text-ink-3">ECPay Payment</p>
      <h2 className="mt-2 font-serif text-2xl text-ink">選擇付款方式</h2>
      <p className="mt-2 text-sm leading-6 text-ink-2">
        應付金額 NT$ {booking.totalPrice.toLocaleString()}，付款將由綠界科技安全處理。
      </p>

      {notice && (
        <p className="mt-4 border-l border-brand px-3 py-2 text-sm text-ink">{notice}</p>
      )}

      <div className="mt-5">
        <EcpayPaymentOptions value={method} onChange={setMethod} disabled={checkout.isPending} />
      </div>

      {error && (
        <p className="mt-4 border-l border-danger px-3 py-2 text-sm text-danger-subtle-ink" role="alert">
          {error}
        </p>
      )}

      {!payment && (
        <p className="mt-4 text-sm text-ink-2">付款資料仍在建立中，請稍後重新整理頁面。</p>
      )}

      <Button type="button" className="mt-5" disabled={!payment || checkout.isPending} onClick={pay}>
        {checkout.isPending ? '正在連線綠界…' : method === 'Credit' ? '前往信用卡付款' : '取得 ATM 轉帳帳號'}
      </Button>
    </section>
  )
}
