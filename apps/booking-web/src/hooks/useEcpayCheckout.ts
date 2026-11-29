import { useMutation } from '@tanstack/react-query'
import { ecpayApi, type Booking, type EcpayPaymentMethod, type Payment } from '@studio/shared'
import { api, ecpayReturnUrl, publicApiBaseUrl } from '../lib'

interface CheckoutInput {
  booking: Booking
  payment: Payment
  method: EcpayPaymentMethod
  clientBackPath: string
}

export function useEcpayCheckout() {
  return useMutation({
    mutationFn: ({ booking, payment, method, clientBackPath }: CheckoutInput) =>
      ecpayApi.startCheckout(api, {
        booking,
        payment,
        method,
        apiBaseUrl: publicApiBaseUrl,
        returnUrl: ecpayReturnUrl,
        clientBackUrl: new URL(clientBackPath, window.location.origin).toString(),
      }),
  })
}
