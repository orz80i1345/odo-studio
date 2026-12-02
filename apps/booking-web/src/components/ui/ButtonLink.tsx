/**
 * ButtonLink — 外觀與 Button 一致的 router Link。
 */
import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { cn } from '@studio/shared'

type Variant = 'primary' | 'secondary' | 'inverse' | 'ghost' | 'paper' | 'outline-light' | 'lime'
type Size = 'sm' | 'md' | 'lg'

const variantClass: Record<Variant, string> = {
  primary: 'bg-brand text-brand-on hover:bg-brand-hover',
  secondary: 'border border-line-strong text-ink hover:border-ink hover:bg-raised',
  inverse: 'bg-raised text-ink hover:bg-surface',
  ghost: 'text-ink hover:bg-ink/5',
  paper: 'bg-canvas text-ink hover:bg-raised',
  'outline-light': 'border border-white/60 text-white hover:bg-white/10',
  lime: 'bg-lime text-ink hover:brightness-95',
}

const sizeClass: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[0.9375rem]',
  lg: 'h-13 px-7 text-base',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium',
    'transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.98]',
    variantClass[variant],
    sizeClass[size],
    className,
  )
}

type Props = ComponentProps<typeof Link> & { variant?: Variant; size?: Size }

export function ButtonLink({ variant, size, className, ...rest }: Props) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />
}
