import { Money } from '@/components/common/money'
import { formatDate, saleTotal } from '@/lib/formatters'
import { Sale, SaleDetail } from '../api'

interface SaleRemitoViewProps {
  sale: Sale
  details: SaleDetail[]
  customerName: string
}

interface RemitoRow {
  key: string
  quantity: string
  description: string
  pricePerKg: number | null
  subtotal: number
}

function buildRows(sale: Sale, details: SaleDetail[]): RemitoRow[] {
  if (details.length > 0) {
    return details.map((detail) => ({
      key: `detail-${detail.id}`,
      quantity: `${detail.weight_kg} kg`,
      description: detail.cut_name,
      pricePerKg: detail.price_per_kg,
      subtotal: detail.subtotal,
    }))
  }

  const rows: RemitoRow[] = []
  if (sale.amount_meat > 0) {
    rows.push({ key: 'meat', quantity: '', description: 'Carne', pricePerKg: null, subtotal: sale.amount_meat })
  }
  if (sale.amount_merchandise > 0) {
    rows.push({ key: 'merch', quantity: '', description: 'Mercadería', pricePerKg: null, subtotal: sale.amount_merchandise })
  }
  return rows
}

export function SaleRemitoView({ sale, details, customerName }: SaleRemitoViewProps) {
  const rows = buildRows(sale, details)

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-5 text-slate-900">
      <div className="flex items-start justify-between border-b border-slate-300 pb-3">
        <div>
          <p className="text-lg font-bold">Carnicería Raúl</p>
          <p className="text-xs text-slate-500">Remito interno</p>
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">Venta #{sale.id}</p>
          <p className="text-slate-500">{formatDate(sale.created_at)}</p>
        </div>
      </div>

      <p className="mt-3 text-sm">
        <span className="text-slate-500">Sr.: </span>
        <span className="font-medium">{customerName}</span>
      </p>

      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="border-b border-slate-300 text-left text-xs uppercase text-slate-500">
            <th className="py-2 font-medium">Cant.</th>
            <th className="py-2 font-medium">Descripción</th>
            <th className="py-2 text-right font-medium">Precio kg</th>
            <th className="py-2 text-right font-medium">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-4 text-center text-slate-500">Sin ítems registrados en esta venta.</td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.key} className="border-b border-slate-100">
                <td className="py-2">{row.quantity}</td>
                <td className="py-2">{row.description}</td>
                <td className="py-2 text-right">{row.pricePerKg === null ? '—' : <Money value={row.pricePerKg} />}</td>
                <td className="py-2 text-right"><Money value={row.subtotal} /></td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="pt-3 text-right font-semibold">Total</td>
            <td className="pt-3 text-right text-base font-bold"><Money value={saleTotal(sale)} /></td>
          </tr>
        </tfoot>
      </table>

      <p className="mt-4 text-center text-xs uppercase tracking-wide text-slate-400">
        Documento no válido como factura
      </p>
    </div>
  )
}
