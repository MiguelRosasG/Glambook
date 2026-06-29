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
  created_at      bigint not null
);
create index idx_clients_user on public.clients(user_id);

create table public.services (
  id       text    primary key,
  user_id  uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  name     text    not null,
  duration integer not null,
  price    numeric not null default 0,
  color    text    not null,
  active   boolean not null default true
);
create index idx_services_user on public.services(user_id);

create table public.appointments (
  id            text    primary key,
  user_id       uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  client_id     text    not null references public.clients(id),
  service_id    text    not null,
  date          text    not null,           -- YYYY-MM-DD
  time          text    not null,           -- HH:MM
  status        text    not null default 'confirmed',
  price         numeric not null default 0,
  duration      integer not null default 60,
  notes         text    not null default '',
  tags          jsonb   not null default '[]'::jsonb,
  history       jsonb   not null default '[]'::jsonb,
  reminder_sent boolean not null default false,
  created_at    bigint  not null
);
create index idx_appointments_client on public.appointments(client_id);
create index idx_appointments_date   on public.appointments(date);
create index idx_appointments_user   on public.appointments(user_id);

create table public.blocks (
  id         text   primary key,
  user_id    uuid   not null references auth.users(id) on delete cascade default auth.uid(),
  date       text   not null,               -- YYYY-MM-DD
  start_time text   not null,               -- HH:MM
  end_time   text   not null,               -- HH:MM
  reason     text   not null default '',
  created_at bigint not null
);
create index idx_blocks_user on public.blocks(user_id);

-- Config: una fila por usuario. El PK es `user_id` (no hay `id` numérico): la
-- app guarda con upsert onConflict user_id y lee su propia fila vía RLS.
create table public.config (
  user_id uuid  primary key references auth.users(id) on delete cascade default auth.uid(),
  data    jsonb not null
);

-- ----------------------------------------------------------------------------
-- Seguridad: RLS activado + acceso solo para el dueño (user_id = auth.uid()).
-- Solo rol `authenticated`: sin sesión no se ve ni se escribe nada. Aunque la
-- app tuviera un bug, el motor impide leer/escribir filas de otro usuario.
-- ----------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['clients','services','appointments','blocks','config']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I on public.%I;', t || '_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());',
      t || '_own', t
    );
    execute format('grant all on table public.%I to authenticated;', t);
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
  status                 text        not null default 'trialing',  -- trialing|active|past_due|canceled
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
