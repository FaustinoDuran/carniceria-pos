import { beforeEach, describe, expect, it, vi } from 'vitest'
import { closeReportPdfService } from '../../features/closes/close-report-pdf.service'
import { createMockExpense, mockCloseReportData } from './mocks'

const { renderPdf } = vi.hoisted(() => ({ renderPdf: vi.fn() }))

vi.mock('../../shared/pdf-renderer', () => ({ renderPdf }))

describe('CloseReportPdfService', () => {
    const pdf = Buffer.from('%PDF')

    beforeEach(() => {
        vi.clearAllMocks()
        renderPdf.mockResolvedValue(pdf)
    })

    it('generates a close report PDF from HTML', async () => {
        const result = await closeReportPdfService.generateCloseReportPdf(mockCloseReportData)
        const [html, options] = renderPdf.mock.calls[0]

        expect(html).toContain('Carniceria POS')
        expect(html).toContain('Reporte de cierre de caja')
        expect(html).toContain(`Cierre #${mockCloseReportData.close.id}`)
        expect(html).toContain('Total ventas')
        expect(html).toContain('Ventas')
        expect(html).toContain('Carne')
        expect(html).toContain('Mercaderia')
        expect(html).toContain('Gastos')
        expect(html).toContain('Deudas generadas')
        expect(html).toContain('Pagos de deuda')
        expect(html).toContain('Subtotal ventas')
        expect(html).toContain('Subtotal carne')
        expect(html).toContain('Subtotal mercaderia')
        expect(html).toContain('Subtotal gastos')
        expect(html).toContain('Subtotal deudas generadas')
        expect(html).toContain('Subtotal deudas cobradas')
        expect(html).toContain('Nro. deuda')
        expect(html).toContain('Juan Perez')
        expect(html).toContain('Balance de ingresos / egresos')
        expect(html).toContain('Cuenta corriente generada')
        expect(html).toContain('Ingreso real (resultado)')
        expect(html).toContain('Cierre final')
        expect(html).toContain('Lo que se vendio y se cobro')
        expect(html).toContain('Donde esta ese dinero')
        expect(html).toContain('Tickets de carne')
        expect(html).toContain('Recibido cta cte')
        expect(html).toContain('Boletas cta cte')
        expect(html).toContain('Arqueo de caja')
        expect(html).toContain('Arqueo de posnet')
        expect(options).toEqual({
            format: 'A4',
            printBackground: true,
            margin: {
                top: '16mm',
                right: '14mm',
                bottom: '16mm',
                left: '14mm',
            },
        })
        expect(result).toBe(pdf)
    })

    it('propagates PDF generation errors', async () => {
        const error = new Error('PDF failed')
        renderPdf.mockRejectedValue(error)

        await expect(closeReportPdfService.generateCloseReportPdf(mockCloseReportData)).rejects.toThrow(error)
    })

    it('marca los montos declarados faltantes en vez de mostrarlos como cero', async () => {
        const report = {
            ...mockCloseReportData,
            summary: {
                ...mockCloseReportData.summary,
                expectedCard: null,
                reconciliation: {
                    ...mockCloseReportData.summary.reconciliation,
                    sideTwo: { ...mockCloseReportData.summary.reconciliation.sideTwo, card: null, total: null },
                    difference: null,
                    cardDifference: null,
                    unexplainedDifference: null,
                },
            },
        }

        await closeReportPdfService.generateCloseReportPdf(report)

        const html = renderPdf.mock.calls[0][0] as string
        expect(html).toContain('sin declarar')
        expect(html).toContain('no se puede calcular el cuadre')
    })

    it('escapes dynamic text before rendering the report HTML', async () => {
        const report = {
            ...mockCloseReportData,
            expenses: [
                createMockExpense({
                    category: '<script>alert(1)</script>',
                    description: 'Gasto "especial" & urgente',
                }),
            ],
        }

        await closeReportPdfService.generateCloseReportPdf(report)

        const html = renderPdf.mock.calls[0][0] as string
        expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
        expect(html).toContain('Gasto &quot;especial&quot; &amp; urgente')
        expect(html).not.toContain('<script>alert(1)</script>')
    })
})
