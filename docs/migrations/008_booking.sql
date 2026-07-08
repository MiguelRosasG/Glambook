-- ============================================================================
-- 008: Reserva online pública (enlace /reserva/<slug>)
-- ============================================================================
-- La config del negocio vive en jsonb, así que los campos nuevos
-- (bookingEnabled, bookingSlug) NO necesitan columnas. Lo único que hace
-- falta en BBDD es garantizar que el slug del enlace es ÚNICO entre negocios
-- (las Edge Functions públicas localizan el negocio por slug).
--
-- Ejecutar en el SQL Editor de Supabase: primero INT, probar, luego PROD.
-- Idempotente.
-- ============================================================================

create unique index if not exists config_booking_slug_key
  on public.config ((data ->> 'bookingSlug'))
  where data ->> 'bookingSlug' is not null and data ->> 'bookingSlug' <> '';
