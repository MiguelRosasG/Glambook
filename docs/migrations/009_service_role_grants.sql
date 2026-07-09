-- ============================================================================
-- 009: Permisos de service_role en las tablas de datos (para Edge Functions)
-- ============================================================================
-- Las Edge Functions públicas de reserva (booking-availability / booking-create)
-- se conectan con el rol `service_role` (salta RLS). Pero saltar RLS NO da el
-- privilegio de tabla: hace falta el GRANT. En prod, al recrearse desde
-- schema.sql, los GRANT se concedieron solo a `authenticated`, así que
-- service_role recibía "permission denied for table config" y la reserva
-- pública fallaba ("Este enlace de reservas no está disponible").
--
-- Ejecutar en el SQL Editor de Supabase (prod y, por consistencia, int).
-- Idempotente. schema.sql ya queda actualizado para BBDD nuevas.
-- ============================================================================

do $$
declare t text;
begin
  foreach t in array array['clients','services','employees','appointments','blocks','config']
  loop
    execute format('grant all on table public.%I to service_role;', t);
  end loop;
end $$;
