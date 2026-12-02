/**
 * Viewfinder — 相機觀景窗：虛線外框、四角刻度、中央準星與錄影點。
 * 包住影像使用；裝飾元素皆 aria-hidden。
 */
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@studio/shared'

interface Props {
  children: ReactNode
  className?: string
  style?: CSSProperties
  reticle?: boolean
  rec?: boolean
  label?: string
}

export function Viewfinder({ children, className, style, reticle = true, rec = false, label }: Props) {
  return (
    <div className={cn('viewfinder overflow-visible', className)} style={style}>
      <div className="absolute inset-0 overflow-hidden">{children}</div>
      <span aria-hidden="true" className="viewfinder-tick left-3 top-3 border-l border-t" />
      <span aria-hidden="true" className="viewfinder-tick right-3 top-3 border-r border-t" />
      <span aria-hidden="true" className="viewfinder-tick bottom-3 left-3 border-b border-l" />
      <span aria-hidden="true" className="viewfinder-tick bottom-3 right-3 border-b border-r" />
      {reticle && (
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[38%] max-w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-cream/45">
          <span className="absolute left-1/2 top-0 h-2.5 w-px -translate-x-1/2 bg-cream/60" />
          <span className="absolute bottom-0 left-1/2 h-2.5 w-px -translate-x-1/2 bg-cream/60" />
          <span className="absolute left-0 top-1/2 h-px w-2.5 -translate-y-1/2 bg-cream/60" />
          <span className="absolute right-0 top-1/2 h-px w-2.5 -translate-y-1/2 bg-cream/60" />
        </span>
      )}
      {rec && (
        <span aria-hidden="true" className="absolute right-4 top-4 flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-wide text-cream">
          <span className="rec-dot size-2 rounded-full bg-[#ff5a3c]" />
          REC
        </span>
      )}
      {label && (
        <span className="absolute bottom-4 left-4 text-[0.6875rem] font-bold tracking-wide text-cream/80">{label}</span>
      )}
    </div>
  )
}
