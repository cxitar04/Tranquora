import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-pill text-button min-h-[44px] px-5 py-3 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        main: 'bg-sunrise text-ink-on-bright hover:bg-[#ffe633]',
        second: 'bg-transparent text-ink border-2 border-line hover:bg-studio',
        quiet: 'bg-transparent text-ink-muted underline underline-offset-4 px-2 hover:text-ink',
      },
      size: { md: '', sm: 'min-h-[44px] px-4 py-2', block: 'w-full' },
    },
    defaultVariants: { variant: 'main', size: 'md' },
  },
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, type = 'button', ...props }, ref) => (
  <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
))
Button.displayName = 'Button'
