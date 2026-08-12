import { LogOut, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/app/providers/auth-provider'

export function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const { authEnabled, signOut, userEmail } = useAuth()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Abrir menú"
          onClick={onMenuClick}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-brand-softer hover:text-brand-darker md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-950">Panel operativo</p>
          <p className="truncate text-xs text-slate-500">{userEmail || 'Backend conectado por API'}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden rounded-full border border-brand/15 bg-brand-softer px-3 py-1 text-xs font-semibold text-brand-darker sm:block">
          Carnicería Raúl
        </div>
        {authEnabled ? (
          <Button aria-label="Cerrar sesión" size="icon" variant="ghost" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </header>
  )
}
