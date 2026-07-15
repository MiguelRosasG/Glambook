-- ============================================================================
-- Glambook · Esquema actual (MULTI-NEGOCIO con login).
--
-- Esta es la foto completa y al día de la base de datos: crear un proyecto
-- Supabase nuevo y correr este script deja el esquema listo (tablas + columna
-- de dueño `user_id` + RLS por usuario), sin pasos olvidados.
--
-- Úsalo para clonar la BBDD en un proyecto Supabase de PRUEBAS (int):
--   Supabase → SQL Editor → New query → pega todo → Run.
--   Luego, en el panel: Authentication → Providers → Email = ON (y Confirm
--   email = OFF para registrarse sin confirmación durante las pruebas).
--
-- IMPORTANTE (ids de negocio): los `id` de clients/services/appointments/blocks
-- son TEXT (no uuid) a propósito. Los registros antiguos de la PWA original usan
-- ids cortos tipo "mq9f6nodo50q" que NO son UUID válidos; por eso la columna debe
-- ser text para aceptarlos. El `user_id` (dueño) sí es uuid: viene de Supabase Auth.
--
-- Este script BORRA y RECREA las tablas: pensado para un entorno vacío/de pruebas.
-- NO lo ejecutes en producción. Para llevar multi-negocio a una BBDD que YA tiene
-- datos (el cutover de prod), se migra EN SITIO (añadir `user_id`, backfill al
-- dueño y RLS) sin borrar nada; ver MULTI_TENANT_PLAN.md.
-- ============================================================================

drop table if exists public.appointments cascade;
drop table if exists public.blocks       cascade;
drop table if exists public.clients      cascade;
drop table if exists public.services     cascade;
drop table if exists public.employees    cascade;
drop table if exists public.config       cascade;
drop table if exists public.subscriptions cascade;

-- ----------------------------------------------------------------------------
-- Tablas
--
-- Cada tabla de datos lleva `user_id` (el dueño). El DEFAULT auth.uid() hace que
-- cada insert se auto-etiquete con el usuario logueado, así la app no necesita
-- mandar `user_id` al crear filas. NOT NULL porque en multi-negocio toda fila
-- tiene dueño (en un alta normal, autenticada, auth.uid() lo rellena).
--
-- ON DELETE CASCADE: al borrar una cuenta de Auth se borran TODOS sus datos
-- (clientas/servicios/citas/bloqueos/config) automáticamente. Cada usuario = un
-- negocio; al darse de baja, sus datos se van con la cuenta (privacidad / "derecho
-- al olvido"). Red de seguridad: borrar una cuenta es una acción deliberada y poco
-- frecuente, y los backups de Supabase (plan Pro) permiten recuperar.
-- ----------------------------------------------------------------------------

-- Los CHECK de cada tabla son la última línea de defensa (ver
-- docs/migrations/004_hardening.sql): aunque un cliente hostil salte la app y
-- hable con la API REST con su JWT, el motor rechaza formatos inválidos, valores
-- fuera de rango y campos desproporcionados (abuso de almacenamiento).

create table public.clients (
  id              text   primary key,
  user_id         uuid   not null references auth.users(id) on delete cascade default auth.uid(),
  name            text   not null,
  phone           text,
  email           text,
  notes           text,
  color           text   not null,
  availability    text   not null default 'any',
  repeat_interval integer,
  birthday        text,
  tags            jsonb  not null default '[]'::jsonb,
  created_at      bigint not null,
  constraint cli_id_len       check (char_length(id) between 1 and 64),
  constraint cli_name_len     check (char_length(name) between 1 and 120),
  constraint cli_phone_len    check (phone is null or char_length(phone) <= 30),
  constraint cli_email_len    check (email is null or char_length(email) <= 254),
  constraint cli_notes_len    check (notes is null or char_length(notes) <= 2000),
  constraint cli_color_len    check (char_length(color) <= 30),
  constraint cli_avail_enum   check (availability in ('any','morning','afternoon')),
  constraint cli_birthday_fmt check (birthday is null or birthday ~ '^\d{4}-\d{2}-\d{2}$'),
  constraint cli_repeat_range check (repeat_interval is null or (repeat_interval > 0 and repeat_interval <= 365)),
  constraint cli_tags_size    check (pg_column_size(tags) <= 5000),
  -- Ids únicos POR USUARIO: permite la FK compuesta de appointments (mismo dueño).
  constraint clients_user_id_id_key unique (user_id, id)
);
create index idx_clients_user on public.clients(user_id);

create table public.services (
  id       text    primary key,
  user_id  uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  name     text    not null,
  duration integer not null,
  price    numeric not null default 0,
  color    text    not null,
  active   boolean not null default true,
  constraint svc_id_len      check (char_length(id) between 1 and 64),
  constraint svc_name_len    check (char_length(name) between 1 and 120),
  constraint svc_duration    check (duration > 0 and duration <= 1440),
  constraint svc_price_range check (price >= 0 and price <= 100000),
  constraint svc_color_len   check (char_length(color) <= 30),
  constraint services_user_id_id_key unique (user_id, id)
);
create index idx_services_user on public.services(user_id);

-- Equipo (profesionales del negocio, migración 006). Son un RECURSO sin login
-- propio: la dueña los crea y les asigna citas/bloqueos. `employee_id` en
-- appointments/blocks apunta aquí SIN FK a propósito (mismo patrón que
-- service_id): borrar una profesional no toca sus citas pasadas.
create table public.employees (
  id         text    primary key,
  user_id    uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  name       text    not null,
  color      text    not null,
  active     boolean not null default true,
  working_hours jsonb,
  created_at bigint  not null,
  constraint emp_id_len    check (char_length(id) between 1 and 64),
  constraint emp_name_len  check (char_length(name) between 1 and 120),
  constraint emp_color_len check (char_length(color) <= 30),
  constraint employees_user_id_id_key unique (user_id, id)
);
create index idx_employees_user on public.employees(user_id);

create table public.appointments (
  id            text    primary key,
  user_id       uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  client_id     text    not null,
  service_id    text    not null,
  -- Profesional asignada (null = sin asignar: ocupa a todo el negocio).
  employee_id   text,
  date          text    not null,           -- YYYY-MM-DD
  time          text    not null,           -- HH:MM
  status        text    not null default 'confirmed',
  price         numeric not null default 0,
  duration      integer not null default 60,
  notes         text    not null default '',
  tags          jsonb   not null default '[]'::jsonb,
  history       jsonb   not null default '[]'::jsonb,
  reminder_sent boolean not null default false,
  -- Token del enlace de auto-gestión del cliente (reservas online). null a mano.
  manage_token  text,
  created_at    bigint  not null,
  constraint appt_id_len      check (char_length(id) between 1 and 64),
  constraint appt_date_format check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  constraint appt_time_format check (time ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  constraint appt_status_enum check (status in ('confirmed','pending','completed','cancelled','noshow','reschedule')),
  constraint appt_price_range check (price >= 0 and price <= 100000),
  constraint appt_duration    check (duration > 0 and duration <= 1440),
  constraint appt_notes_len   check (char_length(notes) <= 2000),
  constraint appt_hist_size   check (pg_column_size(history) <= 50000),
  constraint appt_tags_size   check (pg_column_size(tags) <= 5000),
  constraint appt_svc_len     check (char_length(service_id) <= 64),
  constraint appt_emp_len     check (employee_id is null or char_length(employee_id) <= 64),
  constraint appointments_user_id_id_key unique (user_id, id),
  -- FK compuesta: una cita solo puede referenciar clientas DEL MISMO usuario.
  constraint appointments_user_client_fkey
    foreign key (user_id, client_id) references public.clients (user_id, id)
);
create index idx_appointments_client on public.appointments(client_id);
create index idx_appointments_date   on public.appointments(date);
create index idx_appointments_user   on public.appointments(user_id);
-- Búsqueda por token de auto-gestión (enlace del cliente). Único e indexado.
create unique index idx_appointments_manage_token on public.appointments(manage_token) where manage_token is not null;

create table public.blocks (
  id         text   primary key,
  user_id    uuid   not null references auth.users(id) on delete cascade default auth.uid(),
  date       text   not null,               -- YYYY-MM-DD
  start_time text   not null,               -- HH:MM
  end_time   text   not null,               -- HH:MM
  reason     text   not null default '',
  -- Repetición semanal: null = puntual (solo `date`); array de días de la semana
  -- (0=Dom..6=Sáb, como getDay()) = se repite esos días desde `date` en adelante.
  recurrence jsonb,
  -- Profesional a la que bloquea (null = bloquea a todo el negocio).
  employee_id text,
  created_at bigint not null,
  constraint blk_id_len       check (char_length(id) between 1 and 64),
  constraint blk_date_format  check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  constraint blk_start_format check (start_time ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  constraint blk_end_format   check (end_time ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  constraint blk_range        check (end_time > start_time),
  constraint blk_reason_len   check (char_length(reason) <= 500),
  constraint blk_recurrence   check (recurrence is null or jsonb_typeof(recurrence) = 'array'),
  constraint blk_emp_len      check (employee_id is null or char_length(employee_id) <= 64),
  constraint blocks_user_id_id_key unique (user_id, id)
);
create index idx_blocks_user on public.blocks(user_id);

-- Config: una fila por usuario. El PK es `user_id` (no hay `id` numérico): la
-- app guarda con upsert onConflict user_id y lee su propia fila vía RLS.
create table public.config (
  user_id uuid  primary key references auth.users(id) on delete cascade default auth.uid(),
  data    jsonb not null,
  constraint cfg_data_size check (pg_column_size(data) <= 200000)
);

-- ----------------------------------------------------------------------------
-- Seguridad: RLS activado + acceso solo para el dueño (user_id = auth.uid()).
-- Solo rol `authenticated`: sin sesión no se ve ni se escribe nada. Aunque la
-- app tuviera un bug, el motor impide leer/escribir filas de otro usuario.
-- ----------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['clients','services','employees','appointments','blocks','config']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I on public.%I;', t || '_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());',
      t || '_own', t
    );
    execute format('grant all on table public.%I to authenticated;', t);
    -- service_role (Edge Functions públicas de reserva): salta RLS, pero
    -- necesita el GRANT igualmente. Ver docs/migrations/009_service_role_grants.sql.
    execute format('grant all on table public.%I to service_role;', t);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Suscripciones (monetización SaaS). Una fila por usuario con su estado de pago.
-- RLS de SOLO LECTURA para el dueño: el cliente nunca escribe su estado; lo crea
-- el trigger (trial) y lo actualiza la Edge Function de Stripe (service_role).
-- Detalle y notas en docs/migrations/002_billing.sql.
-- ----------------------------------------------------------------------------

create table public.subscriptions (
  user_id                uuid        primary key references auth.users(id) on delete cascade default auth.uid(),
  status                 text        not null default 'trialing'
                         constraint sub_status_enum check (status in ('trialing','active','past_due','canceled')),
  plan                   text,
  trial_end              timestamptz not null default (now() + interval '14 days'),
  current_period_end     timestamptz,
  stripe_customer_id     text,
  stripe_subscription_id text,
  updated_at             timestamptz not null default now()
);
create index idx_subscriptions_customer on public.subscriptions(stripe_customer_id);

alter table public.subscriptions enable row level security;
drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own on public.subscriptions
  for select to authenticated using (user_id = auth.uid());
grant select on table public.subscriptions to authenticated;

create or replace function public.handle_new_user_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.subscriptions (user_id, status, trial_end)
  values (new.id, 'trialing', now() + interval '14 days')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_subscription on auth.users;
create trigger on_auth_user_created_subscription
  after insert on auth.users
  for each row execute function public.handle_new_user_subscription();

-- ============================================================================
-- Tiempo real (Supabase Realtime) — equivale a la migración 007
-- ============================================================================
-- Eventos de cambio en las tablas de datos: la app se suscribe (filtrando por
-- user_id) y dispara su sincronización al recibirlos. REPLICA IDENTITY FULL
-- para que los DELETE lleguen a suscripciones con filtro.

do $$
declare
  t text;
begin
  foreach t in array array['appointments', 'blocks', 'clients', 'services', 'employees', 'config']
  loop
    execute format('alter table public.%I replica identity full', t);
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
