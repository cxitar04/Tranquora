import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const base = 'w-full rounded-input border border-line bg-night px-3 py-2.5 text-body text-ink placeholder:text-ink-muted/70 min-h-[44px]'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(base, className)} {...p} />
))
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(base, 'resize-y', className)} {...p} />
))
Textarea.displayName = 'Textarea'

export function Label({ htmlFor, children, hint }: { htmlFor: string; children: React.ReactNode; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block">
      <span className="text-label text-ink">{children}</span>
      {hint && <span className="block text-label font-normal text-ink-muted">{hint}</span>}
    </label>
  )
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null
  return <p id={id} role="alert" className="mt-1 flex items-center gap-1.5 text-label text-ink"><AlertCircle aria-hidden className="h-4 w-4" />{children}</p>
}
