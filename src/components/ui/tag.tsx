import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Tag({ children, coach, className }: { children: ReactNode; coach?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill px-3 py-0.5 text-[12px] leading-[18px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap',
        coach ? 'bg-sunrise text-ink-on-bright' : 'border border-line/60 text-ink',
        className,
      )}
    >
      {children}
    </span>
  )
}
