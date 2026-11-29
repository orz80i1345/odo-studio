import type { ApiClient } from '../client'
import type { Booking, Payment } from '../../types'

export type EcpayPaymentMethod = 'Credit' | 'ATM'

interface EcpayCheckoutResponse {
  payment_url: string
  token: string
  merchant_trade_no: string
}

interface StartEcpayCheckoutInput {
  booking: Booking
  payment: Payment
  method: EcpayPaymentMethod
  apiBaseUrl: string
  returnUrl: string
  clientBackUrl: string
}

/**
 * 建立綠界付款連結。
 *
 * 金額仍須由 ECPay callback workflow 以 DB 中的 booking/payment 金額再次核對，
 * 不能只信任瀏覽器送出的 total_amount。
 */
export async function startCheckout(api: ApiClient, input: StartEcpayCheckoutInput) {
  const { booking, payment, method } = input
  // 目前預約採全額付款；以 booking.total_price 為畫面端的唯一金額來源。
  // Callback workflow 還是必須重新查 DB 比對，不能只依賴這個值。
  const amount = Math.round(booking.totalPrice)
  if (amount < 1) throw new Error('付款金額不正確，請聯絡管理員。')

  const cachedUrl = stringValue(payment.metadata.ecpayPaymentUrl)
  const cachedMethod = stringValue(payment.metadata.ecpayPaymentMethod)
  if (cachedUrl && cachedMethod === method) {
    return toAbsolutePaymentUrl(cachedUrl, input.apiBaseUrl)
  }

  const merchantTradeNo = buildMerchantTradeNo(booking.id, payment.id, method)
  const paymentMethod = method === 'Credit' ? 'ecpay_credit_card' : 'ecpay_atm'

  // 先保存交易編號，讓公開 callback workflow 能以此找到原付款紀錄。
  await api.patch(`/payments/${payment.id}`, {
    payment_method: paymentMethod,
    ecpay_merchant_trade_no: merchantTradeNo,
    metadata: JSON.stringify({
      ...payment.metadata,
      ecpayPaymentMethod: method,
      ecpayPaymentUrl: undefined,
      ecpayPaymentToken: undefined,
      ecpayCheckoutStartedAt: new Date().toISOString(),
    }),
  })

  const response = await api.post<EcpayCheckoutResponse>('/ecpay/checkout', {
    merchant_trade_no: merchantTradeNo,
    type: 'once',
    payment_type: method,
    total_amount: amount,
    item_name: `ODE 攝影棚預約 ${booking.bookingNumber}`,
    trade_desc: 'ODE Studio 攝影棚預約',
    return_url: input.returnUrl,
    client_back_url: input.clientBackUrl,
    ...(method === 'Credit'
      ? {
        payment_credit_card: {
          type: 'once',
          union_pay: 0,
          is_redeem: false,
          is_binding_card: false,
        },
      }
      : {
        payment_atm: {
          // 綠界 ATM 僅接受 1–60「天」，這裡採最短的 1 天。
          expire_date: 1,
          payment_info_url: input.returnUrl,
        },
      }),
  })

  if (!response.payment_url || !response.merchant_trade_no) {
    throw new Error('綠界未回傳付款連結，請稍後再試。')
  }

  // 付款連結快取失敗不應阻擋已建立成功的綠界交易；交易編號已在 checkout 前保存。
  await api.patch(`/payments/${payment.id}`, {
    payment_method: paymentMethod,
    ecpay_merchant_trade_no: response.merchant_trade_no,
    metadata: JSON.stringify({
      ...payment.metadata,
      ecpayPaymentMethod: method,
      ecpayPaymentUrl: response.payment_url,
      ecpayPaymentToken: response.token,
      ecpayCheckoutStartedAt: new Date().toISOString(),
    }),
  }).catch(() => undefined)

  return toAbsolutePaymentUrl(response.payment_url, input.apiBaseUrl)
}

/** 綠界交易編號只使用英數字且限制在 20 碼內。 */
function buildMerchantTradeNo(bookingId: number, paymentId: number, method: EcpayPaymentMethod) {
  const bookingPart = Math.trunc(bookingId).toString(36).toUpperCase()
  const paymentPart = Math.trunc(paymentId).toString(36).toUpperCase()
  const methodPart = method === 'Credit' ? 'C' : 'A'
  const value = `OD${bookingPart}P${paymentPart}${methodPart}`
  if (value.length > 20) throw new Error('交易編號超過綠界限制，請聯絡管理員。')
  return value
}

function toAbsolutePaymentUrl(paymentUrl: string, apiBaseUrl: string) {
  return new URL(paymentUrl, apiBaseUrl.replace(/\/$/, '') + '/').toString()
}

function stringValue(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : undefined
}
