-- ============================================================================
-- Glambook · Migración 003 · Arreglar ON DELETE CASCADE de las FK a auth.users.
--
-- Problema: en bases creadas ANTES de la decisión de `on delete cascade`, las
-- claves foráneas user_id -> auth.users quedaron sin cascada. Resultado: borrar
-- una cuenta de Auth falla con
--   "violates foreign key constraint clients_user_id_fkey ... still referenced".
-- Esto rompe el borrado de cuenta (derecho al olvido).
--
-- Solución: recrear esas FK con `on delete cascade`. Idempotente y no destructivo
-- (no borra datos; solo cambia la regla de borrado en cascada).
--
-- Ejecutar en cualquier BBDD que tenga el problema (int seguro; prod ya recreada
-- desde schema.sql lo tiene bien, pero ejecutarlo es inofensivo y deja todo igual).
-- ============================================================================

alter table public.clients drop constraint if exists clients_user_id_fkey;
alter table public.clients add constraint clients_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.services drop constraint if exists services_user_id_fkey;
alter table public.services add constraint services_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.appointments drop constraint if exists appointments_user_id_fkey;
alter table public.appointments add constraint appointments_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.blocks drop constraint if exists blocks_user_id_fkey;
alter table public.blocks add constraint blocks_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.config drop constraint if exists config_user_id_fkey;
alter table public.config add constraint config_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

-- Nota: la FK appointments.client_id -> clients(id) se deja en NO ACTION (por
-- defecto). El borrado de cuenta funciona igualmente: las citas se borran por su
-- propia cascada de user_id, y la comprobación NO ACTION se valida al final de la
-- sentencia (cuando ya no quedan citas que referencien a esa clienta).
