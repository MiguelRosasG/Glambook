-- ============================================================================
-- Glambook · Migración 002 · Suscripciones (planes + trial + Stripe).
--
-- Añade la capa de monetización SaaS:
--   - Tabla `subscriptions`: una fila por usuario (dueño) con su estado de pago.
--   - Trial automático de 14 días al registrarse (trigger sobre auth.users).
--   - RLS de SOLO LECTURA para el dueño: el cliente NUNCA escribe su estado.
--     Solo lo escribe la Edge Function de Stripe (con service_role, que salta RLS).
--
-- Idempotente: se puede ejecutar varias veces sin romper nada.
--
-- Ejecutar en el SQL Editor de Supabase. Primero en INT para probar; luego, una
-- vez validado, en PROD (la tabla nueva no toca los datos de negocio existentes).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Tabla de suscripciones (una por usuario/negocio).
--
-- `status` sigue el vocabulario de Stripe (subconjunto):
--   trialing  -> en periodo de prueba (acceso permitido si trial_end > now()).
--   active    -> suscripción pagada al día (acceso permitido).
--   past_due  -> pago fallido pendiente de reintento (acceso bloqueado).
--   canceled  -> cancelada/expirada (acceso bloqueado).
--
-- Los ids de Stripe (customer/subscription) los rellena la Edge Function tras el
-- primer Checkout. Empiezan en NULL: durante el trial aún no hay nada en Stripe.
-- ----------------------------------------------------------------------------

create table if not exists public.subscriptions (
  user_id                uuid        primary key references auth.users(id) on delete cascade default auth.uid(),
  status                 text        not null default 'trialing',
  plan                   text,                 -- p. ej. 'basic' (id de precio interno)
  trial_end              timestamptz not null default (now() + interval '14 days'),
  current_period_end     timestamptz,          -- fin del periodo pagado (lo fija Stripe)
  stripe_customer_id     text,
  stripe_subscription_id text,
  updated_at             timestamptz not null default now()
);

create index if not exists idx_subscriptions_customer on public.subscriptions(stripe_customer_id);

-- ----------------------------------------------------------------------------
-- Seguridad: RLS. El dueño solo puede LEER su fila. No hay políticas de
-- insert/update/delete para `authenticated`, así que el cliente no puede tocar
-- su estado de pago. La fila la crea el trigger (security definer) al registrarse
-- y la actualiza la Edge Function de Stripe (service_role, que salta RLS).
-- ----------------------------------------------------------------------------

alter table public.subscriptions enable row level security;

drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own on public.subscriptions
  for select to authenticated
  using (user_id = auth.uid());

grant select on table public.subscriptions to authenticated;

-- ----------------------------------------------------------------------------
-- Trial automático: al crear una cuenta en Auth, se inserta su fila de
-- suscripción con 14 días de prueba. `security definer` para poder escribir
-- saltándose la RLS (el trigger corre como dueño de la función).
-- ----------------------------------------------------------------------------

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

-- ----------------------------------------------------------------------------
-- Backfill: usuarios que YA existían antes de esta migración no tienen fila.
-- Les damos un trial de 14 días desde ahora para no dejarles fuera.
-- ----------------------------------------------------------------------------

insert into public.subscriptions (user_id, status, trial_end)
select u.id, 'trialing', now() + interval '14 days'
from auth.users u
left join public.subscriptions s on s.user_id = u.id
where s.user_id is null;
