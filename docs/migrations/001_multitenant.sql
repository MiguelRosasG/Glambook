-- ============================================================================
-- Migración 001 · Mono-negocio -> Multi-negocio (login + datos por usuario)
--
-- Para actualizar EN SITIO una BBDD que YA tiene datos (p. ej. el cutover de
-- PRODUCCIÓN), sin borrar nada. Si en cambio creas una BBDD nueva y vacía desde
-- cero, NO uses esto: usa docs/schema.sql (que ya incluye todo el esquema).
--
-- Probada en int. Orden de ejecución:
--   1) Panel: Authentication → Providers → Email = ON.
--   2) BLOQUE 1 (idempotente): añade user_id + índices + config por usuario + RLS.
--   3) Crear/registrar tu usuario en Supabase Auth y copiar su uuid (Users).
--   4) BLOQUE 2: asigna los datos existentes a ese uuid y hace user_id NOT NULL.
--   5) En la app, poner VITE_AUTH=true para ese entorno y desplegar.
--
-- El Bloque 1 se puede re-ejecutar sin error (converge desde cualquier estado).
-- ============================================================================


-- ---------------------------------------------------------------------------
-- BLOQUE 1 (idempotente): columnas user_id + índices + config por usuario + RLS
-- ---------------------------------------------------------------------------

-- user_id en las 4 tablas de datos (+ índices)
alter table public.clients      add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table public.services     add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table public.appointments add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table public.blocks       add column if not exists user_id uuid references auth.users(id) default auth.uid();
create index if not exists idx_clients_user      on public.clients(user_id);
create index if not exists idx_services_user     on public.services(user_id);
create index if not exists idx_appointments_user on public.appointments(user_id);
create index if not exists idx_blocks_user       on public.blocks(user_id);

-- config: de fila única (id=1) a una por usuario (PK = user_id)
alter table public.config add column if not exists user_id uuid references auth.users(id) default auth.uid();
delete from public.config where user_id is null;
do $$
begin
  -- Si aún existe la columna id (esquema viejo), quitar su PK y la columna.
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'config' and column_name = 'id'
  ) then
    alter table public.config drop constraint if exists config_pkey;
    alter table public.config drop column id;
  end if;
  -- Asegurar que user_id es el PK (solo si la tabla no tiene ya uno).
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.config'::regclass and contype = 'p'
  ) then
    alter table public.config add primary key (user_id);
  end if;
end $$;

-- Políticas RLS por dueño (reemplazan las abiertas <tabla>_all_anon)
do $$
declare t text;
begin
  foreach t in array array['clients','services','appointments','blocks','config']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I on public.%I;', t || '_all_anon', t);
    execute format('drop policy if exists %I on public.%I;', t || '_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());',
      t || '_own', t);
    execute format('grant all on table public.%I to authenticated;', t);
  end loop;
end $$;


-- ---------------------------------------------------------------------------
-- BLOQUE 2: ejecutar DESPUÉS de crear tu usuario. Sustituye el uuid de abajo.
-- Asigna los datos existentes (sin dueño) a tu cuenta y hace user_id obligatorio.
-- (config no necesita backfill: la app crea tu fila al primer guardado.)
-- ---------------------------------------------------------------------------
do $$
declare uid uuid := 'PEGA_AQUI_TU_UID';
begin
  update public.clients      set user_id = uid where user_id is null;
  update public.services     set user_id = uid where user_id is null;
  update public.appointments set user_id = uid where user_id is null;
  update public.blocks       set user_id = uid where user_id is null;
  alter table public.clients      alter column user_id set not null;
  alter table public.services     alter column user_id set not null;
  alter table public.appointments alter column user_id set not null;
  alter table public.blocks       alter column user_id set not null;
end $$;
