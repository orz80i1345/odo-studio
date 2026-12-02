/**
 * PageHeader — 頁首標題：大標 + 一段說明，左對齊。
 * eyebrow 只在它提供真正的脈絡時顯示（例如「預約 / 河日攝影棚」）。
 */
import type { ReactNode } from 'react'
import { cn } from '@studio/shared'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({ eyebrow, title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('grid gap-6 pb-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-3 text-sm text-ink-3">{eyebrow}</p>}
        <h1 className="max-w-4xl text-[2.75rem] font-extrabold leading-[0.98] tracking-[-0.05em] text-ink md:text-[5rem]">{title}</h1>
        {subtitle && <p className="mt-4 max-w-[38rem] text-base leading-relaxed text-ink-2 md:text-lg">{subtitle}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  )
}
