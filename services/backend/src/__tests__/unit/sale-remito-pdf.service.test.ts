import { beforeEach, describe, expect, it, vi } from 'vitest'
import { saleRemitoPdfService } from '../../features/sales/sale-remito-pdf.service'
import { createMockCustomer, createMockSale, createMockSaleDetail } from './mocks'

const { renderPdf } = vi.hoisted(() => ({ renderPdf: vi.fn() }))

vi.mock('../../shared/pdf-renderer', () => ({ renderPdf }))

describe('SaleRemitoPdfService', () => {
    const pdf = Buffer.from('%PDF')

    beforeEach(() => {
        vi.clearAllMocks()
        renderPdf.mockResolvedValue(pdf)
    })

    it('generates a two-copy sale remito PDF from HTML', async () => {
        const result = await saleRemitoPdfService.generateSaleRemitoPdf({
            sale: createMockSale({ id: 3, amount_meat: 2000, amount_merchandise: 500, created_at: new Date('2026-06-11T12:00:00Z') }),
            details: [createMockSaleDetail({ cut_name: 'Asado', price_per_kg: 1000, weight_kg: 2, subtotal: 2000 })],
            customer: createMockCustomer({ id: 9, name: 'Ana', last_name: 'Lopez' }),
        })
        const [html, options] = renderPdf.mock.calls[0]

        expect(html).toContain('REMITO INTERNO')
        expect(html).toContain('Carnicería Raúl')
        expect(html).toContain('Ana Lopez')
        expect(html).toContain('Asado')
        expect(html).toContain('Mercadería')
        expect(html.match(/REMITO INTERNO/g)).toHaveLength(2)
        expect(options).toEqual({
            format: 'A4',
            printBackground: true,
            margin: {
                top: '6mm',
                right: '8mm',
                bottom: '6mm',
                left: '8mm',
            },
        })
        expect(result).toBe(pdf)
    })

    it('renders a Carne row from amount_meat when the sale has no cut details', async () => {
        await saleRemitoPdfService.generateSaleRemitoPdf({
            sale: createMockSale({ id: 5, amount_meat: 3500, amount_merchandise: 800 }),
            details: [],
            customer: null,
        })

        const html = renderPdf.mock.calls[0][0] as string
        expect(html).toContain('<td>Carne</td>')
        expect(html).toContain('3.500,00')
        expect(html).toContain('Mercadería')
        expect(html).toContain('800,00')
    })

    it('renders only a Mercadería row when the sale has no meat and no cut details', async () => {
        await saleRemitoPdfService.generateSaleRemitoPdf({
            sale: createMockSale({ id: 6, amount_meat: 0, amount_merchandise: 1200 }),
            details: [],
            customer: null,
        })

        const html = renderPdf.mock.calls[0][0] as string
        expect(html).not.toContain('<td>Carne</td>')
        expect(html).toContain('Mercadería')
        expect(html).toContain('1.200,00')
    })

    it('renders an empty customer field when no customer is associated', async () => {
        await saleRemitoPdfService.generateSaleRemitoPdf({
            sale: createMockSale({ id: 3, amount_meat: 2000, amount_merchandise: 0 }),
            details: [createMockSaleDetail({ cut_name: 'Vacio', price_per_kg: 1000, weight_kg: 2, subtotal: 2000 })],
            customer: null,
        })

        const html = renderPdf.mock.calls[0][0] as string
        expect(html).toContain('<strong>Sr.:</strong><span></span>')
    })

    it('propagates PDF generation errors', async () => {
        const error = new Error('PDF failed')
        renderPdf.mockRejectedValue(error)

        await expect(saleRemitoPdfService.generateSaleRemitoPdf({
            sale: createMockSale({ id: 3, amount_meat: 2000, amount_merchandise: 0 }),
            details: [createMockSaleDetail()],
            customer: null,
        })).rejects.toThrow(error)
    })
})
