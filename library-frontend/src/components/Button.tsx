import type { ComponentProps } from 'react'
import { Loader2 } from 'lucide-react'

export type ButtonVariant = 'primary' | 'gold' | 'darkOutline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-gradient text-white hover:brightness-110',
  gold: 'bg-accent text-ink hover:bg-accent-dark focus-visible:outline-white',
  darkOutline:
    'border border-white/30 text-white hover:bg-white/10 focus-visible:outline-white',
  ghost: 'border border-line bg-surface text-fg hover:bg-tile-gray',
  danger: 'bg-danger-soft text-danger-fg hover:bg-danger-bg',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
}

/** Shared by <Button> and <ButtonLink> so links look exactly like buttons. */
export const buttonClasses = (
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  extra = '',
) =>
  `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, size, className)}
      {...rest}
    >
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
