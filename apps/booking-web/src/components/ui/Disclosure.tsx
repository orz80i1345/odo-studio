/**
 * Disclosure — 可展開的問答列。高度以 grid-rows 過渡，展開時內容自然推開下方列。
 */
import { useId, useState, type ReactNode } from 'react'
import { cn } from '@studio/shared'

export function Disclosure({ question, children, className }: { question: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  return (
    <div className={className}>
      <h3 className="text-[1.0625rem] font-extrabold tracking-normal md:text-lg">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-6 py-5 text-left text-ink"
        >
          {question}
          <span aria-hidden="true" className="relative inline-flex size-5 shrink-0 items-center justify-center">
            <span className="absolute h-px w-3.5 bg-ink" />
            <span className={cn('absolute h-3.5 w-px bg-ink transition-transform duration-300 ease-[var(--ease-out-soft)]', open && 'rotate-90 scale-y-0')} />
          </span>
        </button>
      </h3>
      <div id={panelId} role="region" className="disclosure-panel" data-open={open} aria-hidden={!open}>
        <div>
          <div className={cn('max-w-xl pb-6 text-ink-2 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')}>{children}</div>
        </div>
      </div>
    </div>
  )
}
