import { ArrowLeft, Download } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/common/page-header'
import { Spinner } from '@/components/common/spinner'
import { Button } from '@/components/ui/button'
import { formatDate, formatTime } from '@/lib/formatters'
import { useCloseReport, useDownloadClosePdf } from '../hooks'
import { CloseReportView } from '../components/close-report-view'

export function CloseDetailPage() {
  const params = useParams()
  const closeId = Number(params.id)
  // Comparte la misma query que CloseReportView (React Query deduplica): una sola llamada.
  const report = useCloseReport(closeId)
  const downloadPdf = useDownloadClosePdf()

  const close = report.data?.close

  return (
    <>
      <div className="mb-3">
        <Link to="/cierres" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-brand-dark">
          <ArrowLeft className="h-4 w-4" /> Volver a cierres
        </Link>
      </div>
      <PageHeader
        title={`Cierre #${closeId}`}
        description={close ? `${formatDate(close.start_at)} · ${formatTime(close.start_at)} a ${formatTime(close.end_at)}` : undefined}
        actions={
          <Button onClick={() => downloadPdf.mutate(closeId)} disabled={downloadPdf.isPending}>
            {downloadPdf.isPending ? <><Spinner size="sm" /> Descargando…</> : <><Download className="h-4 w-4" /> Descargar PDF</>}
          </Button>
        }
      />
      <CloseReportView closeId={closeId} />
    </>
  )
}
