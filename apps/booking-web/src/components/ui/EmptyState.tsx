import type { ReactNode } from 'react'

interface Props { title: string; description?: string; action?: ReactNode }

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="rounded-2xl bg-surface px-6 py-14 text-center">
      <p className="text-xl font-medium text-ink">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
