import { DebtData, toWholePeso } from '@carniceria/shared'
import { PoolClient } from 'pg'
import { withTransaction } from '../../shared/transaction.helper'
import { debtRepository } from './debt.repository'
import { DebtFilters, DebtPaymentEventFilters, IDebtService } from './debt.service.interface'
import { Debt } from './models/debt.model'
import { DebtDTO } from './models/debt.dto'
import { DebtPaymentEvent } from './models/debtPaymentEvent.model'
import { RecordDebtPayment } from './models/recordDebtPayment.model'
import { BusinessError, NotFoundError } from '../../shared/errors'

export class DebtService implements IDebtService {
    async create(data: DebtDTO, client?: PoolClient): Promise<Debt> {
        const dto = new DebtDTO(data)
        return debtRepository.create(dto, client)
    }

    async search(filters?: DebtFilters): Promise<Debt[]> {
        return debtRepository.getAll(filters)
    }

    async getById(id: number): Promise<Debt> {
        const debt = await debtRepository.getById(id)

        if (!debt) {
            throw new NotFoundError('Debt not found')
        }

        return debt
    }

    async recordPayment(id: number, close_id: number, data: unknown): Promise<DebtPaymentEvent | null> {
        const paymentData = new RecordDebtPayment(data)

        return withTransaction(async (client) => {
            const debt = await debtRepository.getByIdForUpdate(id, client)
            if (!debt) {
                return null
            }

            if (debt.status === 'paid') {
                throw new BusinessError('Debt is already settled')
            }

            // El saldo se maneja en pesos enteros. Cobrar por encima del saldo salda la
            // deuda: se registra exactamente el saldo pendiente y el resto es vuelto (no
            // entra a la caja), asi el cajero puede tipear un entero sin romper el cuadre.
            const outstanding = toWholePeso(debt.amount)
            const effectivePaid = Math.min(paymentData.paid_amount, outstanding)

            if (effectivePaid <= 0) {
                throw new BusinessError('Payment amount must be greater than 0')
            }

            const remainingAmount = outstanding - effectivePaid
            const nextStatus: DebtData['status'] = remainingAmount === 0 ? 'paid' : 'partial'

            const updatedDebt = await debtRepository.updatePaymentState(
                id,
                {
                    amount: remainingAmount,
                    status: nextStatus,
                    pay_method: paymentData.pay_method,
                },
                client,
            )

            if (!updatedDebt) {
                return null
            }

            const settledPayment = new RecordDebtPayment({
                paid_amount: effectivePaid,
                pay_method: paymentData.pay_method,
            })

            return debtRepository.createPaymentEvent(id, close_id, settledPayment, client)
        })
    }

    async getPaymentEvents(filters?: DebtPaymentEventFilters): Promise<DebtPaymentEvent[]> {
        return debtRepository.getPaymentEvents(filters)
    }
}

export const debtService = new DebtService()
