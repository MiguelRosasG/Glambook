-- ============================================================================
-- 007: Tiempo real entre dispositivos (Supabase Realtime)
-- ============================================================================
-- Activa los eventos de cambio (postgres_changes) en las tablas de datos del
-- negocio. La app se suscribe filtrando por su user_id y, al recibir un
-- evento, dispara la sincronización de siempre: un cambio hecho en el móvil
-- aparece solo en el PC (y viceversa) mientras la app esté abierta.
--
-- Ejecutar en el SQL Editor de Supabase: primero en INT, probar, luego PROD.
-- Idempotente: se puede ejecutar dos veces sin error.
--
-- Notas:
-- - REPLICA IDENTITY FULL es necesario para que los eventos DELETE lleguen a
--   suscripciones con filtro (sin él, el borrado solo trae la clave primaria
--   y el filtro por user_id lo descarta). Coste extra de WAL insignificante
--   a esta escala.
-- - RLS sigue mandando: cada usuario solo recibe eventos de SUS filas.
-- ============================================================================

do $$
declare
  t text;
begin
  foreach t in array array['appointments', 'blocks', 'clients', 'services', 'employees', 'config']
  loop
    -- Eventos DELETE con filtro necesitan la fila completa en el WAL.
    execute format('alter table public.%I replica identity full', t);

    -- Añadir a la publicación de Realtime solo si no está ya (idempotencia).
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
