import { z } from 'zod'
import { nonNegativeMoney } from './money'

export const CreateCloseSchema = z.object({
  start_at: z.coerce.date(),
})

export const FinishCloseSchema = z.object({
  end_at: z.coerce.date(),
  total_income: nonNegativeMoney().default(0),
  total_expense: nonNegativeMoney().default(0),
  expected_cash: nonNegativeMoney().nullable(),
  expected_card: nonNegativeMoney().nullable().default(null),
})

export const CloseSchema = z.object({
  id: z.number().int().positive(),
  start_at: z.coerce.date(),
  end_at: z.coerce.date().nullable(),
  total_income: nonNegativeMoney(),
  total_expense: nonNegativeMoney(),
  expected_cash: nonNegativeMoney().nullable(),
  expected_card: nonNegativeMoney().nullable().default(null),
})

export type CreateCloseData = z.infer<typeof CreateCloseSchema>
export type FinishCloseData = z.infer<typeof FinishCloseSchema>
export type CloseData = z.infer<typeof CloseSchema>
