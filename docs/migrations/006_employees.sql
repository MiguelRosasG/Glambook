-- ============================================================================
-- 006 · Equipo (profesionales del negocio)
--
-- Nivel A del multi-empleado: los profesionales son un RECURSO del negocio
-- (sin login propio). La dueña los crea en Ajustes → Equipo y asigna citas y
-- bloqueos a cada uno; la agenda se puede filtrar por profesional y los solapes
-- pasan a comprobarse POR profesional (dos citas a la misma hora con distinta
-- profesional son válidas).
--
-- Qué añade:
--   1. Tabla `employees` (misma forma que `services`: dueño + RLS + CHECKs).
--   2. Columna `employee_id` en `appointments` y `blocks`.
--      - null = sin asignar. Semántica: ocupa a TODO el negocio (así un negocio
--        sin equipo conserva exactamente el comportamiento de siempre).
--      - Sin FK a propósito: mismo patrón que `service_id`. Borrar una
--        profesional no toca sus citas pasadas; la UI muestra "eliminada".
--
-- Idempotente: se puede ejecutar más de una vez sin error.
-- Aplicar en int y DESPUÉS en prod, ANTES de desplegar la app con esta feature
-- (la app envía `employee_id` en cada upsert; sin la columna, el sync falla).
-- ============================================================================

-- 1. Tabla de profesionales -------------------------------------------------

create table if not exists public.employees (
  id         text    primary key,
  user_id    uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  name       text    not null,
  color      text    not null,
  active     boolean not null default true,
  created_at bigint  not null,
  constraint emp_id_len    check (char_length(id) between 1 and 64),
  constraint emp_name_len  check (char_length(name) between 1 and 120),
  constraint emp_color_len check (char_length(color) <= 30),
  constraint employees_user_id_id_key unique (user_id, id)
);
create index if not exists idx_employees_user on public.employees(user_id);

alter table public.employees enable row level security;
drop policy if exists employees_own on public.employees;
create policy employees_own on public.employees
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant all on table public.employees to authenticated;

-- 2. Asignación en citas y bloqueos -----------------------------------------

alter table public.appointments add column if not exists employee_id text;
alter table public.appointments drop constraint if exists appt_emp_len;
alter table public.appointments
  add constraint appt_emp_len check (employee_id is null or char_length(employee_id) <= 64);

alter table public.blocks add column if not exists employee_id text;
alter table public.blocks drop constraint if exists blk_emp_len;
alter table public.blocks
  add constraint blk_emp_len check (employee_id is null or char_length(employee_id) <= 64);
