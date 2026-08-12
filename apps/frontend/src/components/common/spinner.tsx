import { cn } from '@/lib/utils'

const sizes = {
  sm: 'h-3.5 w-3.5 border-2',
  default: 'h-4 w-4 border-2',
  lg: 'h-6 w-6 border-[3px]',
} as const

interface SpinnerProps {
  size?: keyof typeof sizes
  className?: string
  label?: string
}

/** Indicador de carga giratorio. Hereda el color del texto (currentColor). */
export function Spinner({ size = 'default', className, label = 'Cargando' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        'inline-block animate-spin rounded-full border-current border-t-transparent align-[-0.125em]',
        sizes[size],
        className,
      )}
    />
  )
}
