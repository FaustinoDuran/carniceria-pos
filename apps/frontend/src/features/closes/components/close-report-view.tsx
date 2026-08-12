import { ReactNode, useState } from 'react'
import { Scale, ScrollText } from 'lucide-react'
import { Money } from '@/components/common/money'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { formatMoney, formatTime, payMethodLabel, saleTotal } from '@/lib/formatters'
import { useCloseReport } from '../hooks'

const SALES_PREVIEW_LIMIT = 50

function toneClass(value: number | null): string {
  if (value === null) return 'text-slate-500'
  if (value < 0) return 'text-brand-dark'
  return 'text-emerald-700'
}

function differenceLabel(value: number): string {
  return value < 0 ? 'Faltante' : value > 0 ? 'Sobrante' : 'Sin diferencia'
}

function StatItem({ label, value, tone }: { label: string; value: number | null; tone?: 'pos' | 'neg' }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-surface-muted/50 px-3 py-2.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cn('mt-0.5 text-lg font-bold tabular-nums', tone === 'neg' ? 'text-brand-dark' : tone === 'pos' ? 'text-emerald-700' : 'text-slate-900')}>
        {formatMoney(value)}
      </p>
    </div>
  )
}

function CheckLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-2.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <span className="text-sm text-slate-600">{children}</span>
    </div>
  )
}

export function CloseReportSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-200/60" />)}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-slate-200/50" />
    </div>
  )
}

/**
 * Reporte de cierre reutilizable. La consulta se dispara solo cuando `enabled`
 * es true, de modo que el reporte del "ojito" se carga recien al abrir el panel
 * o entrar al detalle, nunca al montar la lista.
 */
export function CloseReportView({ closeId, enabled = true }: { closeId: number; enabled?: boolean }) {
  const report = useCloseReport(closeId, enabled)
  const [showAllSales, setShowAllSales] = useState(false)

  if (report.isLoading || report.isPending) return <CloseReportSkeleton />
  if (!report.data) return <p className="py-6 text-center text-sm text-slate-500">No se pudo cargar el reporte del cierre.</p>

  const { summary, sales, debts, expenses } = report.data
  const { reconciliation: rec } = summary
  const sortedSales = [...sales.all].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  const visibleSales = showAllSales ? sortedSales : sortedSales.slice(0, SALES_PREVIEW_LIMIT)

  const totalIncome = summary.totalSales + summary.totalDebtPaid
  const totalOutflow = summary.totalExpenses + summary.totalDebtGenerated + summary.realIncome
  const balance = totalIncome - totalOutflow

  const payRows: Array<[string, number, number]> = [
    ['Efectivo', sales.byPayMethod.cash.length, summary.totalCash],
    ['Tarjeta', sales.byPayMethod.card.length, summary.totalCard],
    ['Transferencia', sales.byPayMethod.transfer.length, summary.totalTransfer],
    ['Cuenta corriente', sales.byPayMethod.cc.length, summary.totalDebtGenerated],
  ]

  return (
    <div className="space-y-5">
      {/* Resumen general */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <ScrollText className="h-5 w-5 text-brand" />
          <CardTitle>Resumen del cierre</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatItem label="Total ventas" value={summary.totalSales} />
          <StatItem label="Ventas efectivo" value={summary.totalCash} />
          <StatItem label="Ventas transferencia" value={summary.totalTransfer} />
          <StatItem label="Ventas tarjeta" value={summary.totalCard} />
          <StatItem label="CC generada" value={summary.totalDebtGenerated} />
          <StatItem label="Deudas cobradas" value={summary.totalDebtPaid} />
          <StatItem label="Gastos" value={summary.totalExpenses} tone="neg" />
          <StatItem label="Ingreso real" value={summary.realIncome} tone="pos" />
          <StatItem label="Efectivo contado" value={summary.expectedCash} />
          <StatItem label="Cierre de posnet" value={summary.expectedCard} />
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* Cierre final: cuadre de dos columnas */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Scale className="h-5 w-5 text-brand" />
            <CardTitle>Cierre final</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">① Lo que se vendió y se cobró</p>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex justify-between py-1.5"><span>Tickets de carne</span><Money value={rec.sideOne.meat} /></div>
                <div className="flex justify-between py-1.5"><span>Vinería / mercadería</span><Money value={rec.sideOne.merchandise} /></div>
                <div className="flex justify-between py-1.5"><span>Recibido cta cte</span><Money value={rec.sideOne.debtPaid} /></div>
                <div className="flex justify-between py-1.5 font-semibold"><span>Total ①</span><Money value={rec.sideOne.total} /></div>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">② Dónde está ese dinero</p>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex justify-between py-1.5"><span>Efectivo contado <span className="text-xs text-slate-400">declarado</span></span><Money value={rec.sideTwo.cash} /></div>
                <div className="flex justify-between py-1.5"><span>Cierre de posnet <span className="text-xs text-slate-400">declarado</span></span><Money value={rec.sideTwo.card} /></div>
                <div className="flex justify-between py-1.5"><span>M.P <span className="text-xs text-slate-400">transferencias</span></span><Money value={rec.sideTwo.transfer} /></div>
                <div className="flex justify-between py-1.5"><span>Boletas cta cte <span className="text-xs text-slate-400">vendido, no cobrado</span></span><Money value={rec.sideTwo.debtGenerated} /></div>
                <div className="flex justify-between py-1.5"><span>Gastos pagados <span className="text-xs text-slate-400">salieron de caja</span></span><Money value={rec.sideTwo.expenses} /></div>
                <div className="flex justify-between py-1.5 font-semibold"><span>Total ②</span><Money value={rec.sideTwo.total} /></div>
              </div>
            </div>
            <div className={cn('flex items-center justify-between rounded-xl border px-4 py-3', rec.difference === 0 ? 'border-emerald-200 bg-emerald-50' : 'border-brand/20 bg-brand-softer')}>
              <span className="text-sm font-medium text-slate-700">Diferencia ② − ① <span className="text-xs text-slate-400">debe dar cero</span></span>
              {rec.difference === null ? (
                <span className="text-sm font-semibold text-slate-500">Sin declarar</span>
              ) : (
                <span className={cn('text-lg font-bold tabular-nums', rec.difference === 0 ? 'text-emerald-700' : 'text-brand-dark')}>{formatMoney(rec.difference)}</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Arqueo + métodos */}
        <div className="grid gap-5">
          <Card>
            <CardHeader><CardTitle>Arqueo de caja</CardTitle></CardHeader>
            <CardContent>
              <CheckLine label="Arqueo de caja">
                contado {formatMoney(rec.sideTwo.cash)} − teórico {formatMoney(rec.theoreticalCash)} ={' '}
                {rec.cashDifference === null ? <strong>sin declarar</strong> : (
                  <strong className={toneClass(rec.cashDifference)}>{formatMoney(rec.cashDifference)} ({differenceLabel(rec.cashDifference)})</strong>
                )}
              </CheckLine>
              <CheckLine label="Arqueo de posnet">
                declarado {formatMoney(rec.sideTwo.card)} − teórico {formatMoney(rec.theoreticalCard)} ={' '}
                {rec.cardDifference === null ? <strong>sin declarar</strong> : (
                  <strong className={toneClass(rec.cardDifference)}>{formatMoney(rec.cardDifference)} ({differenceLabel(rec.cardDifference)})</strong>
                )}
              </CheckLine>
              {rec.unexplainedDifference !== null && rec.unexplainedDifference !== 0 ? (
                <CheckLine label="Diferencia no explicada">
                  <strong className="text-brand-dark">{formatMoney(rec.unexplainedDifference)}</strong> — revisar ventas en cuenta corriente sin deuda asociada
                </CheckLine>
              ) : null}
              <p className="mt-2 text-xs text-slate-400">
                Teórico de caja = ventas en efectivo + cobros de cta cte en efectivo − gastos pagados. Teórico de posnet = ventas con tarjeta + cobros de cta cte con tarjeta.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Ventas por método de pago</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Método</TableHead><TableHead className="text-right">Cant.</TableHead><TableHead className="text-right">Importe</TableHead></TableRow></TableHeader>
                <TableBody>
                  {payRows.map(([label, count, amount]) => (
                    <TableRow key={label}>
                      <TableCell>{label}</TableCell>
                      <TableCell className="text-right tabular-nums">{count}</TableCell>
                      <TableCell className="text-right"><Money value={amount} /></TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="font-semibold">
                    <TableCell>Total</TableCell>
                    <TableCell className="text-right tabular-nums">{sales.all.length}</TableCell>
                    <TableCell className="text-right"><Money value={summary.totalSales} /></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Balance ingresos / egresos */}
      <Card>
        <CardHeader><CardTitle>Balance de ingresos y egresos</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Concepto</TableHead><TableHead className="text-right">Ingresos</TableHead><TableHead className="text-right">Egresos</TableHead></TableRow></TableHeader>
            <TableBody>
              <TableRow><TableCell>Total ventas</TableCell><TableCell className="text-right"><Money value={summary.totalSales} /></TableCell><TableCell className="text-right text-slate-400">—</TableCell></TableRow>
              <TableRow><TableCell>Deudas cobradas</TableCell><TableCell className="text-right"><Money value={summary.totalDebtPaid} /></TableCell><TableCell className="text-right text-slate-400">—</TableCell></TableRow>
              <TableRow><TableCell>Gastos</TableCell><TableCell className="text-right text-slate-400">—</TableCell><TableCell className="text-right"><Money value={summary.totalExpenses} /></TableCell></TableRow>
              <TableRow><TableCell>Cuenta corriente generada</TableCell><TableCell className="text-right text-slate-400">—</TableCell><TableCell className="text-right"><Money value={summary.totalDebtGenerated} /></TableCell></TableRow>
              <TableRow><TableCell>Ingreso real (resultado)</TableCell><TableCell className="text-right text-slate-400">—</TableCell><TableCell className="text-right"><Money value={summary.realIncome} /></TableCell></TableRow>
              <TableRow className="font-semibold"><TableCell>Totales</TableCell><TableCell className="text-right"><Money value={totalIncome} /></TableCell><TableCell className="text-right"><Money value={totalOutflow} /></TableCell></TableRow>
              <TableRow className="font-bold"><TableCell>Balance</TableCell><TableCell className={cn('text-right', toneClass(balance))} colSpan={2}><Money value={balance} /></TableCell></TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detalle de ventas */}
      <Card>
        <CardHeader><CardTitle>Ventas ({sortedSales.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="max-h-[420px] overflow-y-auto">
            <Table>
              <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Hora</TableHead><TableHead>Pago</TableHead><TableHead className="text-right">Carne</TableHead><TableHead className="text-right">Mercadería</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
              <TableBody>
                {visibleSales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="text-slate-500">#{sale.id}</TableCell>
                    <TableCell>{formatTime(sale.created_at)}</TableCell>
                    <TableCell>{payMethodLabel(sale.pay_method)}</TableCell>
                    <TableCell className="text-right"><Money value={sale.amount_meat} /></TableCell>
                    <TableCell className="text-right"><Money value={sale.amount_merchandise} /></TableCell>
                    <TableCell className="text-right font-medium"><Money value={saleTotal(sale)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {sortedSales.length > SALES_PREVIEW_LIMIT ? (
            <div className="flex justify-center">
              <Button variant="outline" size="sm" onClick={() => setShowAllSales((v) => !v)}>
                {showAllSales ? 'Mostrar menos' : `Ver todas (${sortedSales.length})`}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Gastos y deudas */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Gastos</CardTitle></CardHeader>
          <CardContent>
            {expenses.length ? expenses.map((expense) => (
              <div key={expense.id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-b-0"><span>{expense.category}</span><Money value={expense.amount} /></div>
            )) : <p className="text-sm text-slate-400">Sin gastos.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>CC generada</CardTitle></CardHeader>
          <CardContent>
            {debts.generated.length ? debts.generated.map((debt) => (
              <div key={debt.id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-b-0"><span>Deuda #{debt.id} · Venta #{debt.sales_id}</span><Money value={debt.amount} /></div>
            )) : <p className="text-sm text-slate-400">Sin cuenta corriente generada.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Deudas cobradas</CardTitle></CardHeader>
          <CardContent>
            {debts.paid.length ? debts.paid.map((payment) => (
              <div key={payment.id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-b-0"><span>{payMethodLabel(payment.pay_method)} · Deuda #{payment.debt_id}</span><Money value={payment.paid_amount} /></div>
            )) : <p className="text-sm text-slate-400">Sin deudas cobradas.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
