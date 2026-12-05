import * as C from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Checkbox({ id, checked, onCheckedChange, children, disabled, className }: { id: string; checked: boolean; onCheckedChange: (v: boolean) => void; children: ReactNode; disabled?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-start gap-3 min-h-[44px] py-2', disabled && 'opacity-60', className)}>
      <C.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={v => onCheckedChange(v === true)}
        className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border-2 border-line bg-night data-[state=checked]:bg-ink data-[state=checked]:border-ink disabled:cursor-not-allowed"
      >
        <C.Indicator><Check className="h-4 w-4 text-night" strokeWidth={3} /></C.Indicator>
      </C.Root>
      <label htmlFor={id} className={cn('cursor-pointer font-semibold', disabled && 'cursor-not-allowed')}>{children}</label>
    </div>
  )
}
