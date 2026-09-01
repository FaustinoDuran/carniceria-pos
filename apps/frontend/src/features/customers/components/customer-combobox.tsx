import { useMemo } from 'react'
import { Combobox, ComboboxOption } from '@/components/ui/combobox'
import { useCustomers } from '../hooks'

interface CustomerComboboxProps {
  value: number | undefined
  onChange: (id: number | undefined) => void
  disabled?: boolean
}

export function CustomerCombobox({ value, onChange, disabled }: CustomerComboboxProps) {
  const customersQuery = useCustomers()

  const options = useMemo<ComboboxOption[]>(
    () =>
      (customersQuery.data ?? []).map((customer) => ({
        value: customer.id,
        label: `${customer.name} ${customer.last_name}`,
        keywords: `${customer.dni ?? ''} ${customer.phone ?? ''}`,
      })),
    [customersQuery.data],
  )

  return (
    <Combobox
      value={value ?? null}
      onChange={(next) => onChange(next ?? undefined)}
      options={options}
      disabled={disabled || customersQuery.isLoading}
      placeholder={customersQuery.isLoading ? 'Cargando clientes…' : 'Buscar cliente por nombre o DNI'}
      emptyText="Ningún cliente coincide"
    />
  )
}
