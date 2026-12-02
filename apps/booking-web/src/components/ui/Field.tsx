/**
 * Field — 表單標籤 + 輸入區 + 錯誤訊息 + 幫助文字。
 */
import type { ReactNode } from 'react'
import { cn } from '@studio/shared'

interface FieldProps {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  className?: string
  children: ReactNode
}

export function Field({ label, htmlFor, hint, error, required, className, children }: FieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-1 text-ink-3" aria-hidden="true">*</span>}
      </label>
      {children}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {!error && hint && <p className="text-sm text-ink-3">{hint}</p>}
    </div>
  )
}
