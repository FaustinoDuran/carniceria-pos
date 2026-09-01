import { Check, ChevronDown, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface ComboboxOption {
  value: number
  label: string
  /** Texto extra por el que también se puede buscar (DNI, teléfono, apodo…). */
  keywords?: string
}

interface ComboboxProps {
  value: number | null
  onChange: (value: number | null) => void
  options: ComboboxOption[]
  placeholder?: string
  emptyText?: string
  disabled?: boolean
  className?: string
}

const DIACRITICS = new RegExp('[\\u0300-\\u036f]', 'g')

/** Quita acentos y pasa a minúsculas para comparar sin distinción. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(DIACRITICS, '').toLowerCase()
}

export function Combobox({
  value,
  onChange,
  options,
  placeholder = 'Buscar…',
  emptyText = 'Sin resultados',
  disabled = false,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selected = useMemo(() => options.find((option) => option.value === value) ?? null, [options, value])

  const filtered = useMemo(() => {
    const term = normalize(query.trim())
    if (!term) return options
    return options.filter((option) => normalize(`${option.label} ${option.keywords ?? ''}`).includes(term))
  }, [options, query])

  useEffect(() => {
    setHighlight(0)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  function commit(option: ComboboxOption) {
    onChange(option.value)
    setOpen(false)
    setQuery('')
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) setOpen(true)
      setHighlight((current) => Math.min(current + 1, filtered.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = filtered[highlight]
      if (option) commit(option)
    } else if (event.key === 'Escape') {
      setOpen(false)
      setQuery('')
    }
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div
        className={cn(
          'flex h-10 w-full items-center gap-1 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100',
          disabled && 'cursor-not-allowed bg-slate-100',
        )}
      >
        <input
          ref={inputRef}
          className="flex-1 bg-transparent outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
          disabled={disabled}
          placeholder={selected ? selected.label : placeholder}
          value={open ? query : selected?.label ?? ''}
          onChange={(event) => {
            setQuery(event.target.value)
            if (!open) setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
        />
        {selected && !disabled ? (
          <button
            type="button"
            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            onClick={() => {
              onChange(null)
              setQuery('')
              inputRef.current?.focus()
            }}
            aria-label="Limpiar selección"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
      </div>

      {open && !disabled ? (
        <div className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-md border border-slate-200 bg-white p-1 shadow-md">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-500">{emptyText}</p>
          ) : (
            filtered.map((option, index) => (
              <button
                key={option.value}
                type="button"
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-sm px-3 py-2 text-left text-sm outline-none',
                  index === highlight ? 'bg-slate-100' : 'hover:bg-slate-100',
                )}
                onMouseEnter={() => setHighlight(index)}
                onClick={() => commit(option)}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value ? <Check className="h-4 w-4 shrink-0 text-brand" /> : null}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
