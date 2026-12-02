/**
 * BookingSuccessPage — 預約完成 / 待付款
 *
 * 路徑：/bookings/:bookingId/success
 *
 * 呈現：
 *  - 「已建立預約，狀態為待付款」的訊息
 *  - BookingSummary（訂單摘要）
 *  - ECPay 信用卡 / ATM 付款
 *  - CTA：回到我的預約 / 再訂一個時段
 */
import { Link, useParams, useSearchParams } from 'react-router'
import { Check } from 'lucide-react'
import { Spinner } from '@studio/shared'
import { useBooking } from '../hooks/useMyBookings'
import { useStudio } from '../hooks/useStudios'
import { useScenes } from '../hooks/useScenes'
import { useBookingEquipment } from '../hooks/useEquipment'
import { useBookingPayments } from '../hooks/usePayments'
import { BookingSummary } from '../components/Booking/BookingSummary'
import { BookingStatusBadge } from '../components/Booking/BookingStatusBadge'
import { EcpayPaymentPanel } from '../components/Booking/EcpayPaymentPanel'

export function BookingSuccessPage() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const [params] = useSearchParams()
  const bookingIdNum = bookingId ? Number(bookingId) : undefined

  const { data: booking, isLoading } = useBooking(bookingIdNum)
  const { data: studio } = useStudio(booking?.studioId)
  const { data: scenes } = useScenes(booking?.studioId)
  const { data: bookingEquipment } = useBookingEquipment(bookingIdNum)
  const { data: payments, isLoading: isLoadingPayments } = useBookingPayments(bookingIdNum)

  if (isLoading || isLoadingPayments) return <div className="py-16 text-center"><Spinner /></div>
  if (!booking || !studio) return <p className="py-16 text-center text-ink-2">找不到此預約。</p>

  const sceneNames =
    scenes?.items.filter((s) => booking.sceneIds.includes(s.id)).map((s) => s.name) ?? []

  const paymentLabel = booking.depositAmount >= booking.totalPrice ? '應付全額' : '訂金'
  const equipmentNames = bookingEquipment?.map((item) => item.name) ?? []
  const equipmentTotal = bookingEquipment?.reduce((sum, item) => sum + item.subtotal, 0) ?? 0
  const payment = payments?.find((item) => item.status === 'pending' || item.status === 'failed') ?? payments?.[0]
  const initialMethod = params.get('method') === 'ATM' ? 'ATM' : 'Credit'
  const checkoutNotice = params.get('checkout') === 'failed'
    ? '預約已成功建立，但剛才未能開啟綠界付款頁。請在下方重新選擇付款方式。'
    : undefined

  return (
    <div className="space-y-8">
      {/* 頂部橫幅：確認訊息 */}
      <header className="rounded-[var(--radius-media)] bg-ink p-6 text-ink-on md:p-10">
        <div className="flex items-start gap-4">
          <div className="mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-sun text-ink">
            <Check className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-3xl font-extrabold text-ink-on md:text-4xl">預約已建立</h1>
              <BookingStatusBadge booking={booking} />
            </div>
            <p className="mt-2 text-ink-on/70">
              訂單編號 <span className="font-medium tabular-nums text-ink-on">{booking.bookingNumber}</span>
              　·　請完成綠界付款，即可正式確認檔期。
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        {/* 付款資訊 */}
        <div className="min-w-0 space-y-6">
          {booking.paymentStatus !== 'paid' && (
            <EcpayPaymentPanel
              booking={booking}
              payment={payment}
              initialMethod={initialMethod}
              notice={checkoutNotice}
              clientBackPath={`/bookings/${booking.id}/success`}
            />
          )}

          {/* CTA */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/my-bookings"
              className="inline-flex h-11 items-center rounded-full bg-brand px-5 text-[0.9375rem] font-medium text-brand-on hover:bg-brand-hover"
            >
              查看我的預約
            </Link>
            <Link to="/spaces" className="text-sm text-ink-2 hover:text-ink underline underline-offset-4">
              再看看其他空間
            </Link>
          </div>
        </div>

        {/* 側欄：訂單摘要 */}
        <aside className="h-fit">
          <BookingSummary
            studio={studio}
            startAt={booking.startAt}
            endAt={booking.endAt}
            totalPrice={booking.totalPrice}
            sceneNames={sceneNames}
            bookingNumber={booking.bookingNumber}
            extraRows={[
              ...(equipmentNames.length > 0 ? [{ label: '器材', value: equipmentNames.join('、') }] : []),
              ...(equipmentTotal > 0 ? [{ label: '器材租借', value: `NT$ ${equipmentTotal.toLocaleString()}` }] : []),
              { label: paymentLabel, value: `NT$ ${booking.depositAmount.toLocaleString()}` },
            ]}
          />
        </aside>
      </div>
    </div>
  )
}
