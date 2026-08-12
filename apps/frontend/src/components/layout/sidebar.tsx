import { CreditCard, History, LockKeyhole, ReceiptText, ShoppingCart, Users, WalletCards } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

const items = [
  { to: '/ventas', label: 'Ventas', icon: ShoppingCart },
  { to: '/ventas/historial', label: 'Historial', icon: History },
  { to: '/gastos', label: 'Gastos', icon: ReceiptText },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/cuentas-corrientes', label: 'Cuentas corrientes', icon: CreditCard },
  { to: '/cierres', label: 'Cierre de caja', icon: LockKeyhole },
]

export function Sidebar({ open = false, onClose }: { open?: boolean; onClose?: () => void }) {
  return (
    <>
      {/* Overlay para mobile */}
      <div
        className={cn(
          'fixed inset-0 z-30 bg-[#1c1413]/45 backdrop-blur-sm transition-opacity md:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out',
          'md:translate-x-0',
          open ? 'translate-x-0 shadow-panel' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <div className="brand-accent-bar flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm">
            <WalletCards className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-950">Carnicería Raúl</p>
            <p className="text-xs text-slate-500">Punto de venta</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) => cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-soft text-brand-darker shadow-sm'
                  : 'text-slate-600 hover:bg-brand-softer hover:text-brand-darker',
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4 text-xs text-slate-400">
          Carnicería Raúl · POS
        </div>
      </aside>
    </>
  )
}
