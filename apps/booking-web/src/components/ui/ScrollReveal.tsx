import type { ReactNode } from 'react'

interface ScrollRevealProps {
  children: ReactNode
  className?: string
  /** 保留舊參數以相容既有呼叫；改版後不再做逐區塊進場動畫。 */
  delay?: number
  distance?: number
}

/**
 * ScrollReveal — 改版後為單純的區塊容器。
 * 逐段淡入會讓頁面像模板；動畫集中在首頁進場與使用者操作回饋。
 */
export function ScrollReveal({ children, className }: ScrollRevealProps) {
  return <div className={className}>{children}</div>
}
