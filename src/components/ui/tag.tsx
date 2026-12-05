import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Tag({ children, coach, className }: { children: ReactNode; coach?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-label whitespace-nowrap',
        coach ? 'bg-sunrise text-ink-on-bright' : 'border border-line text-ink',
        className,
      )}
    >
      {children}
    </span>
  )
}
