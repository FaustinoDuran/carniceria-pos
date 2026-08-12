-- Elimina los centavos de los SALDOS de deuda pendientes.
--
-- El bug: `debts.amount` guarda el saldo pendiente, que podia tener centavos nacidos de
-- ventas por peso (kg x precio/kg). La UI muestra los montos sin decimales
-- (maximumFractionDigits: 0), asi que el cajero veia el saldo redondeado, tipeaba un
-- entero que superaba el saldo real con centavos, y el backend rechazaba el cobro.
--
-- De aca en adelante el redondeo a peso entero lo garantiza el contrato Zod compartido
-- (packages/shared/src/schemas/money.ts): `debts.amount` se crea redondeado y el service
-- clampea el cobro al saldo. Esta migracion solo normaliza los saldos historicos.
--
-- NOTA: a proposito NO tocamos sale_details / sales / debt_payment_events / closes:
--   * sale_details tiene el CHECK (subtotal = round(price_per_kg * weight_kg, 2)); redondear
--     price o subtotal por separado rompe ese invariante y distorsiona ventas historicas.
--     Los inserts nuevos ya quedan consistentes (el DTO recomputa el subtotal desde el
--     precio redondeado). Sus centavos historicos son inofensivos.
--   * los demas montos no tienen filas con centavos o no bloquean ninguna operacion.

UPDATE debts
SET amount = ROUND(amount)
WHERE amount <> ROUND(amount);
