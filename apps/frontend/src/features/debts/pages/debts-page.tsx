import { useMemo, useState } from 'react'
import { CalendarSearch, Eye, Receipt, X } from 'lucide-react'
import { PageHeader } from '@/components/common/page-header'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'
import { Money } from '@/components/common/money'
import { Spinner } from '@/components/common/spinner'
import { DecimalInput } from '@/components/common/decimal-input'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDate, formatMoney, formatTime, payMethodLabel } from '@/lib/formatters'
import { Customer } from '@/features/customers/api'
import { useCustomers } from '@/features/customers/hooks'
import { SaleRemitoView } from '@/features/sales/components/sale-remito-view'
import { useSale, useSaleDetails } from '@/features/sales/hooks'
import { Debt } from '../api'
import { useDebtPayments, useDebts, useRecordDebtPayment } from '../hooks'

const statusLabel: Record<Debt['status'], string> = {
  pending: 'Pendiente',
  partial: 'Parcial',
  paid: 'Pagada',
}

/** Devuelve true si la fecha ISO cae dentro del rango [from, to] (por día). */
function inDateRange(value: string, from: string, to: string): boolean {
  if (!from && !to) return true
  const day = value.slice(0, 10)
  if (from && day < from) return false
  if (to && day > to) return false
  return true
}

function DateRangeFilter({ from, to, onFrom, onTo, onClear }: {
  from: string
  to: string
  onFrom: (value: string) => void
  onTo: (value: string) => void
  onClear: () => void
}) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-surface-muted/60 p-3">
      <CalendarSearch className="mt-6 hidden h-4 w-4 text-brand sm:block" />
      <div className="space-y-1">
        <Label className="text-xs text-slate-500">Desde</Label>
        <Input type="date" className="w-40" value={from} onChange={(e) => onFrom(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-slate-500">Hasta</Label>
        <Input type="date" className="w-40" value={to} onChange={(e) => onTo(e.target.value)} />
      </div>
      {from || to ? (
        <Button variant="outline" size="sm" onClick={onClear}><X className="h-4 w-4" /> Limpiar</Button>
      ) : null}
    </div>
  )
}

function PaymentHistory({ debt, from, to }: { debt: Debt; from: string; to: string }) {
  const payments = useDebtPayments(debt.id)
  if (payments.isLoading) return <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size="sm" /> Cargando pagos…</p>
  const filtered = (payments.data || []).filter((payment) => inDateRange(payment.created_at, from, to))
  if (!payments.data?.length) return <p className="text-sm text-slate-500">Sin pagos registrados para esta deuda.</p>
  if (!filtered.length) return <p className="text-sm text-slate-500">Sin pagos en el rango de fechas seleccionado.</p>
  return (
    <div className="space-y-2">
      {filtered.map((payment) => (
        <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-sm">
          <div className="flex flex-col">
            <span className="font-medium text-slate-800">{formatDate(payment.created_at)} · {formatTime(payment.created_at)}</span>
            <span className="text-xs text-slate-500">{payMethodLabel(payment.pay_method)} · Venta #{debt.sales_id} · Deuda #{debt.id}</span>
          </div>
          <span className="font-semibold text-emerald-700"><Money value={payment.paid_amount} /></span>
        </div>
      ))}
    </div>
  )
}

function SaleDetailDialog({ saleId, customerName, open, onOpenChange }: {
  saleId: number | null
  customerName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const sale = useSale(saleId ?? 0, open && !!saleId)
  const details = useSaleDetails(saleId ?? 0, open && !!saleId)
  const isLoading = sale.isLoading || details.isLoading

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(94vw,640px)]">
        <DialogHeader>
          <DialogTitle>Detalle de la venta {saleId ? `#${saleId}` : ''}</DialogTitle>
        </DialogHeader>
        {isLoading || !sale.data ? (
          <LoadingState />
        ) : (
          <SaleRemitoView sale={sale.data} details={details.data ?? []} customerName={customerName} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AccountDialog({ customer, open, onOpenChange }: { customer: Customer | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const debts = useDebts(customer ? { customer_id: customer.id } : undefined)
  const recordPayment = useRecordDebtPayment()
  const [activePayment, setActivePayment] = useState<number | null>(null)
  const [paidAmount, setPaidAmount] = useState(0)
  const [payMethod, setPayMethod] = useState<'cash' | 'credit' | 'debit' | 'transfer'>('cash')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [detailSaleId, setDetailSaleId] = useState<number | null>(null)
  const [confirmDebt, setConfirmDebt] = useState<Debt | null>(null)
  const customerName = customer ? `${customer.name} ${customer.last_name}` : ''

  function submitPayment(debt: Debt) {
    recordPayment.mutate({
      debtId: debt.id,
      input: { paid_amount: paidAmount, pay_method: payMethod },
    }, {
      onSuccess: () => {
        setConfirmDebt(null)
        setActivePayment(null)
        setPaidAmount(0)
      },
    })
  }

  const allDebts = debts.data || []
  const pendingDebts = allDebts.filter((debt) => debt.status !== 'paid')
  const totalOwed = pendingDebts.reduce((sum, debt) => sum + debt.amount, 0)
  const filteredPendingDebts = pendingDebts.filter((debt) => inDateRange(debt.created_at, from, to))
  const clearRange = () => { setFrom(''); setTo('') }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(94vw,980px)]">
        <DialogHeader>
          <DialogTitle>Cuenta corriente · {customer?.name} {customer?.last_name}</DialogTitle>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {totalOwed > 0 ? (
              <span className="inline-flex items-center gap-2 rounded-xl border border-brand/15 bg-brand-softer px-4 py-2">
                <span className="text-xs font-medium uppercase tracking-wide text-brand-dark/70">Saldo total</span>
                <span className="text-lg font-bold text-brand-darker"><Money value={totalOwed} /></span>
              </span>
            ) : (
              <Badge variant="success">Cliente al día</Badge>
            )}
            <span className="text-sm text-slate-500">{pendingDebts.length} deuda{pendingDebts.length === 1 ? '' : 's'} pendiente{pendingDebts.length === 1 ? '' : 's'}</span>
          </div>
        </DialogHeader>
        <Tabs defaultValue="debts">
          <TabsList><TabsTrigger value="debts">Resumen de deudas</TabsTrigger><TabsTrigger value="payments">Historial de pagos</TabsTrigger></TabsList>
          <TabsContent value="debts" className="space-y-3">
            <DateRangeFilter from={from} to={to} onFrom={setFrom} onTo={setTo} onClear={clearRange} />
            {debts.isLoading ? <LoadingState /> : !filteredPendingDebts.length ? (
              <EmptyState title={pendingDebts.length ? 'Sin deudas en el rango' : 'Cliente al día'} description={pendingDebts.length ? 'Probá ampliar el rango de fechas.' : undefined} />
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Deuda</TableHead><TableHead>Fecha</TableHead><TableHead>Venta</TableHead><TableHead>Saldo</TableHead><TableHead>Estado</TableHead><TableHead>Acciones</TableHead></TableRow></TableHeader>
                <TableBody>
                  {filteredPendingDebts.map((debt) => (
                    <TableRow key={debt.id}>
                      <TableCell className="font-semibold text-slate-900">#{debt.id}</TableCell>
                      <TableCell>{formatDate(debt.created_at)}</TableCell>
                      <TableCell>#{debt.sales_id}</TableCell>
                      <TableCell><Money value={debt.amount} /></TableCell>
                      <TableCell><Badge variant={debt.status === 'partial' ? 'warning' : 'danger'}>{statusLabel[debt.status]}</Badge></TableCell>
                      <TableCell>
                        {activePayment === debt.id ? (
                          <div className="flex flex-wrap items-end gap-2">
                            <div className="space-y-1"><Label>Monto</Label><DecimalInput className="w-32" max={debt.amount} value={paidAmount} onChange={(e) => setPaidAmount(Number(e.target.value))} /></div>
                            <Select value={payMethod} onValueChange={(value) => setPayMethod(value as typeof payMethod)}>
                              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="cash">Efectivo</SelectItem>
                                <SelectItem value="credit">Crédito</SelectItem>
                                <SelectItem value="debit">Débito</SelectItem>
                                <SelectItem value="transfer">Transferencia</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button size="sm" onClick={() => setConfirmDebt(debt)} disabled={recordPayment.isPending || paidAmount <= 0}>
                              {recordPayment.isPending ? <><Spinner size="sm" /> Confirmando…</> : 'Confirmar'}
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setActivePayment(null)}>Cancelar</Button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => { setActivePayment(debt.id); setPaidAmount(debt.amount) }}>Registrar pago</Button>
                            <Button size="sm" variant="ghost" onClick={() => setDetailSaleId(debt.sales_id)}><Eye className="h-4 w-4" /> Ver detalle</Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>
          <TabsContent value="payments" className="space-y-3">
            <DateRangeFilter from={from} to={to} onFrom={setFrom} onTo={setTo} onClear={clearRange} />
            {debts.isLoading ? <LoadingState /> : !allDebts.length ? <EmptyState title="Sin movimientos" /> : (
              <div className="grid gap-3">
                {allDebts.map((debt) => (
                  <Card key={debt.id}>
                    <CardHeader className="flex flex-row items-center justify-between gap-2 py-3">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <Receipt className="h-4 w-4 text-brand" />
                        Deuda #{debt.id} · Venta #{debt.sales_id}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setDetailSaleId(debt.sales_id)}><Eye className="h-4 w-4" /> Ver detalle</Button>
                        <Badge variant={debt.status === 'paid' ? 'success' : debt.status === 'partial' ? 'warning' : 'danger'}>{statusLabel[debt.status]}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0"><PaymentHistory debt={debt} from={from} to={to} /></CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
      <SaleDetailDialog
        saleId={detailSaleId}
        customerName={customerName}
        open={detailSaleId !== null}
        onOpenChange={(next) => !next && setDetailSaleId(null)}
      />
      <ConfirmDialog
        open={confirmDebt !== null}
        onOpenChange={(next) => !next && setConfirmDebt(null)}
        title="Confirmar pago"
        description={
          confirmDebt
            ? `Vas a registrar un pago de ${formatMoney(paidAmount)} (${payMethodLabel(payMethod)}) en la deuda #${confirmDebt.id} de ${customerName}.`
            : ''
        }
        confirmLabel="Registrar pago"
        isPending={recordPayment.isPending}
        onConfirm={() => confirmDebt && submitPayment(confirmDebt)}
      />
    </Dialog>
  )
}

export function DebtsPage() {
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const customers = useCustomers(search ? { name: search } : undefined)
  const debts = useDebts()
  const debtByCustomer = useMemo(() => {
    const result = new Map<number, number>()
    debts.data?.forEach((debt) => {
      if (debt.status !== 'paid') {
        result.set(debt.customer_id, (result.get(debt.customer_id) || 0) + debt.amount)
      }
    })
    return result
  }, [debts.data])

  return (
    <>
      <PageHeader title="Cuentas corrientes" description="Seguimiento y cobro de saldos por cliente." />
      <div className="mb-4 max-w-md"><Input placeholder="Buscar cliente" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {customers.isLoading || debts.isLoading ? <LoadingState /> : !customers.data?.length ? <EmptyState title="Sin clientes" /> : (
        <div className="surface-card overflow-hidden rounded-xl">
          {customers.data.map((customer) => {
            const amount = debtByCustomer.get(customer.id) || 0
            return (
              <div key={customer.id} className="flex flex-col gap-3 border-b border-slate-100 p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-950">{customer.name} {customer.last_name}</p>
                  <p className="text-sm text-slate-500">{customer.phone || customer.dni || 'Sin contacto'}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  <div>{amount > 0 ? <Badge variant="danger">Debe <Money value={amount} /></Badge> : <Badge variant="success">Al día</Badge>}</div>
                  <Button variant="outline" onClick={() => setSelectedCustomer(customer)}>Ver cuenta</Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <AccountDialog customer={selectedCustomer} open={!!selectedCustomer} onOpenChange={(open) => !open && setSelectedCustomer(null)} />
    </>
  )
}
