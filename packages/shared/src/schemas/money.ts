import { z } from 'zod'

// El negocio opera en pesos enteros: no se manejan centavos en ningun monto.
// Los centavos nacian de las ventas por peso (kg x precio/kg) y rompian el cobro
// de deudas y el cuadre de caja. Redondeamos todo monto a peso entero en el
// contrato compartido, que es la unica fuente de verdad para front y back.
export const toWholePeso = (value: number): number => Math.round(value)

/** Monto de dinero en pesos enteros, estrictamente mayor a 0. */
export const positiveMoney = (message = 'El monto debe ser mayor a 0') =>
  z.number().positive(message).transform(toWholePeso)

/** Monto de dinero en pesos enteros, mayor o igual a 0. */
export const nonNegativeMoney = (message = 'El monto no puede ser negativo') =>
  z.number().min(0, message).transform(toWholePeso)
