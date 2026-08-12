import { z } from 'zod';
import { nonNegativeMoney } from './money'

export const CreateSalesSchema = z.object({
    amount_meat: nonNegativeMoney().default(0),
    amount_merchandise: nonNegativeMoney().default(0),
    pay_method: z.enum(['cash', 'credit', 'cc', 'debit', 'transfer']),
})

export const SalesSchema = CreateSalesSchema.extend({
    id: z.number().int().positive(),
    close_id: z.number().int().positive().nullable(),
    created_at: z.coerce.date(),
})

export const UpdateSalesSchema = z.object({
    amount_meat: nonNegativeMoney().optional(),
    amount_merchandise: nonNegativeMoney().optional(),
    pay_method: z.enum(['cash', 'credit', 'cc', 'debit', 'transfer']).optional(),
})

export type CreateSalesData = z.infer<typeof CreateSalesSchema>;
export type SalesData = z.infer<typeof SalesSchema>;
export type UpdateSalesData = z.infer<typeof UpdateSalesSchema>;