import { z } from 'zod'
import { CreateSaleDetailSchema, CreateSalesSchema, UpdateSalesSchema } from '@carniceria/shared'
import { DateQueryValueSchema } from './common.schema'

const PayMethodSchema = z.enum(['cash', 'credit', 'cc', 'debit', 'transfer'])

// Tope defensivo: una venta de carniceria no tiene cientos de cortes. Sin limite,
// un array enorme en `details` fuerza al backend a validar y procesar millones de
// items (riesgo de agotar memoria/CPU). 100 es holgado para cualquier venta real.
const MAX_SALE_DETAILS = 100

export const SaleQuerySchema = z.object({
    date: z.union([z.literal('today'), DateQueryValueSchema]).optional(),
    close_id: z.union([z.literal('null'), z.coerce.number().int().positive()]).optional(),
    pay_method: PayMethodSchema.optional(),
    limit: z.coerce.number().int().positive().max(200).optional(),
    offset: z.coerce.number().int().min(0).optional(),
}).strict()

export const CreateSaleRequestSchema = CreateSalesSchema.extend({
    details: z.array(CreateSaleDetailSchema).max(MAX_SALE_DETAILS).optional(),
    customer_id: z.number().int().positive().optional(),
}).strict().superRefine((data, ctx) => {
    if (data.pay_method === 'cc' && data.customer_id === undefined) {
        ctx.addIssue({
            code: 'custom',
            path: ['customer_id'],
            message: 'Customer ID is required for cc sale',
        })
    }
})

export const UpdateSaleRequestSchema = UpdateSalesSchema.extend({
    details: z.array(CreateSaleDetailSchema).max(MAX_SALE_DETAILS).optional(),
    customer_id: z.number().int().positive().optional(),
}).strict()
