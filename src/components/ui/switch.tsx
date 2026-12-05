import * as S from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'

export function Switch({ id, checked, onCheckedChange, label, className }: { id: string; checked: boolean; onCheckedChange: (v: boolean) => void; label: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 min-h-[44px]', className)}>
      <S.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="relative h-7 w-12 shrink-0 rounded-pill border-2 border-line bg-night data-[state=checked]:bg-ink transition-colors duration-300"
      >
        <S.Thumb className="block h-5 w-5 rounded-pill bg-line translate-x-[2px] data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-night transition-transform duration-300" />
      </S.Root>
      <label htmlFor={id} className="cursor-pointer font-semibold">{label}<span className="sr-only">{checked ? ' (on)' : ' (off)'}</span></label>
      <span className="text-label text-ink-muted" aria-hidden>{checked ? 'On' : 'Off'}</span>
    </div>
  )
}
