-- Cierra el Data API (PostgREST/GraphQL) de Supabase para el schema public.
--
-- PROBLEMA: el frontend publica la anon key (VITE_SUPABASE_ANON_KEY) en el bundle.
-- Si las tablas de public conservan los GRANT por defecto a los roles `anon` y
-- `authenticated` y no tienen RLS, cualquiera con esa key puede leer y escribir
-- toda la base vía https://<ref>.supabase.co/rest/v1/<tabla>, SALTEANDO por completo
-- la autenticacion del backend Express. Toda la seguridad de /api queda inutil.
--
-- SOLUCION: el backend se conecta con el rol `postgres` (DATABASE_URL), no con
-- `anon`/`authenticated`. El login del frontend usa GoTrue (supabase.auth), que vive
-- en el schema `auth`, no en `public`. Por eso revocar los permisos de public a
-- `anon`/`authenticated` corta el agujero sin afectar ni al backend ni al login.
--
-- PostgREST evalua primero el GRANT de tabla y despues RLS: sin GRANT, el acceso se
-- rechaza aunque no haya politica. Por eso el REVOKE es suficiente por si solo.
-- El ENABLE RLS se agrega como defensa en profundidad y SOLO si el rol `postgres`
-- saltea RLS (BYPASSRLS), para no dejar al backend sin poder leer.

-- 1) Revocar todos los permisos de public a los roles del Data API (idempotente).
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', api_role);
      -- Evita que objetos futuros creados por el owner vuelvan a conceder acceso.
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', api_role);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', api_role);
    END IF;
  END LOOP;
END $$;

-- 2) Activar RLS (deny-by-default) como segunda barrera, solo si `postgres` saltea RLS.
--    Si no lo hiciera, activar RLS sin politicas dejaria al backend sin leer: en ese
--    caso se saltea y se avisa, y queda protegido igual por el REVOKE de arriba.
DO $$
DECLARE
  postgres_bypasses_rls boolean;
  tbl text;
BEGIN
  SELECT rolbypassrls INTO postgres_bypasses_rls
  FROM pg_roles WHERE rolname = 'postgres';

  IF postgres_bypasses_rls IS TRUE THEN
    FOREACH tbl IN ARRAY ARRAY[
      'customers', 'closes', 'sales', 'sale_details',
      'expenses', 'debts', 'debt_payment_events'
    ] LOOP
      IF EXISTS (
        SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      END IF;
    END LOOP;
  ELSE
    RAISE NOTICE 'El rol postgres no tiene BYPASSRLS: se omite ENABLE RLS para no bloquear al backend. El acceso del Data API ya quedo cerrado por el REVOKE.';
  END IF;
END $$;
