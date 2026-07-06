-- ============================================================================
-- 005 · Bloqueos recurrentes
--
-- Añade a `blocks` la columna `recurrence` para poder repetir un bloqueo por
-- días de la semana (p. ej. la comida cada día, o los lunes por la tarde), sin
-- crearlo a mano día por día.
--
--   null            = bloqueo puntual (solo su día `date`).
--   [0,1,2,3,4,5,6] = cada día (getDay: 0=Dom..6=Sáb).
--   [1,3,5]         = lunes, miércoles y viernes, desde `date` en adelante.
--
-- Idempotente: se puede ejecutar más de una vez sin error. Aplicar en int y prod.
-- ============================================================================

alter table public.blocks add column if not exists recurrence jsonb;

alter table public.blocks drop constraint if exists blk_recurrence;
alter table public.blocks
  add constraint blk_recurrence check (recurrence is null or jsonb_typeof(recurrence) = 'array');
