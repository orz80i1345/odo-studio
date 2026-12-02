import { Building2, CreditCard } from 'lucide-react'
import type { EcpayPaymentMethod } from '@studio/shared'

interface Props {
  value: EcpayPaymentMethod
  onChange: (method: EcpayPaymentMethod) => void
  disabled?: boolean
}

const options: Array<{
  value: EcpayPaymentMethod
  title: string
  description: string
  icon: typeof CreditCard
}> = [
  {
    value: 'Credit',
    title: '信用卡',
    description: '前往綠界安全付款頁，以信用卡一次付清。',
    icon: CreditCard,
  },
  {
    value: 'ATM',
    title: 'ATM 轉帳',
    description: '由綠界產生專屬虛擬帳號，請在 1 天內完成轉帳。',
    icon: Building2,
  },
]

export function EcpayPaymentOptions({ value, onChange, disabled = false }: Props) {
  return (
    <fieldset disabled={disabled}>
      <legend className="sr-only">選擇付款方式</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const selected = option.value === value
          const Icon = option.icon
          return (
            <label
              key={option.value}
              className={[
                'flex cursor-pointer gap-3 rounded-xl border p-4 text-ink-2 transition-colors duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-river',
                selected
                  ? 'border-ink bg-raised'
                  : 'border-line hover:border-line-strong',
                disabled ? 'cursor-not-allowed opacity-60' : '',
              ].join(' ')}
            >
              <input
                type="radio"
                name="ecpay-payment-method"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-medium text-ink">{option.title}</span>
                <span className="mt-1 block text-sm">{option.description}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
