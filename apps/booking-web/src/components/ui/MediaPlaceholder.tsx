/**
 * MediaPlaceholder — 空間尚未上傳照片時的替代畫面：Logo 的日弧與河線。
 */
import { cn } from '@studio/shared'

export function MediaPlaceholder({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn('absolute inset-0 flex flex-col items-center justify-center gap-4 bg-sunken text-ink-3', className)}>
      <svg viewBox="0 0 120 56" className="w-24 md:w-28" aria-hidden="true">
        <path d="M22 44 A38 36 0 0 1 98 44" fill="none" stroke="var(--sun)" strokeWidth="1.25" />
        <path d="M4 46 C30 38 52 52 80 44 S110 40 116 42" fill="none" stroke="var(--river)" strokeWidth="1.25" strokeLinecap="round" />
        <path d="M14 52 C38 46 60 56 86 50" fill="none" stroke="var(--river)" strokeOpacity="0.5" strokeWidth="1" strokeLinecap="round" />
      </svg>
      {label && <span className="text-sm">{label}</span>}
    </div>
  )
}
