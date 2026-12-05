import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Selectable pill. Selected = white fill with night text (sunrise is reserved for main actions, today and the coach). */
export function Pill({ selected, onClick, children, large, role = 'checkbox' }: { selected: boolean; onClick: () => void; children: ReactNode; large?: boolean; role?: 'checkbox' | 'radio' }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 rounded-pill border min-h-[44px] font-semibold transition-colors duration-300',
        large ? 'px-5 py-3 text-body' : 'px-4 py-2 text-[15px]',
        selected ? 'bg-ink text-night border-ink' : 'border-line/60 text-ink hover:bg-night/40',
      )}
    >
      {selected && <span aria-hidden className="h-2 w-2 rounded-pill bg-night" />}
      {children}
    </button>
  )
}
