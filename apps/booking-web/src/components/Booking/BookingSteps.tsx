/**
 * BookingSteps — 預約流程進度：選擇時段 → 確認資料 → 付款。
 */
import { cn } from '@studio/shared'

const STEPS = ['選擇時段', '確認資料', '付款']

export function BookingSteps({ current, className }: { current: 0 | 1 | 2; className?: string }) {
  return (
    <ol aria-label="預約進度" className={cn('flex items-center gap-2 text-sm', className)}>
      {STEPS.map((label, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            {index > 0 && <span aria-hidden="true" className={cn('h-px w-5 sm:w-8', done || active ? 'bg-ink' : 'bg-line-strong')} />}
            <span
              className={cn(
                'inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums transition-colors',
                active && 'bg-ink text-ink-on',
                done && 'bg-river-subtle text-ink',
                !active && !done && 'border border-line-strong text-ink-3',
              )}
            >
              {done ? '✓' : index + 1}
            </span>
            <span className={cn(active ? 'text-ink' : 'text-ink-3', !active && 'hidden sm:inline')}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}
