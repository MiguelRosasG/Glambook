-- ============================================================================
-- 004 · Endurecimiento de la BBDD (integridad de datos + multi-tenant estricto)
--
-- Qué hace:
--   BLOQUE 1  Detección: consultas de solo lectura que listan filas que
--             violarían las nuevas reglas. Ejecutar primero y limpiar si sale algo.
--   BLOQUE 2  CHECK constraints: formatos de fecha/hora, estados válidos, rangos
--             de precio/duración y límites de tamaño de texto/JSONB. Es la última
--             línea de defensa: aunque alguien salte la app y hable con la API
--             REST directamente con su JWT, el motor rechaza datos malformados
--             o desproporcionados (abuso de almacenamiento).
--   BLOQUE 3  Multi-tenant estricto: unique (user_id, id) y la FK de citas
--             pasa a compuesta (user_id, client_id) -> clients (user_id, id),
--             de modo que una cita NO puede referenciar la clienta de otro usuario.
--   BLOQUE 4  (OPCIONAL, comentado) RLS de escritura condicionada a suscripción.
--             Aplicar SOLO al encender el cobro (VITE_BILLING=true en prod).
--
-- Orden de aplicación: int primero, probar la app, luego prod.
-- Los CHECK se añaden con NOT VALID: se aplican YA a escrituras nuevas sin
-- fallar por datos antiguos. El "validate constraint" del final del BLOQUE 2
-- puede ejecutarse después de limpiar lo que salga en el BLOQUE 1.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BLOQUE 1 · Detección de datos que violarían las reglas (solo lectura)
-- ----------------------------------------------------------------------------

select 'appointments: fecha/hora/estado/valores' as problema, id, user_id, date, time, status, price, duration
from public.appointments
where date !~ '^\d{4}-\d{2}-\d{2}$'
   or time !~ '^([01]\d|2[0-3]):[0-5]\d$'
   or status not in ('confirmed','pending','completed','cancelled','noshow','reschedule')
   or price < 0 or price > 100000
   or duration <= 0 or duration > 1440
   or char_length(notes) > 2000
   or pg_column_size(history) > 50000
   or pg_column_size(tags) > 5000;

select 'clients: campos fuera de rango' as problema, id, user_id, name
from public.clients
where char_length(name) = 0 or char_length(name) > 120
   or char_length(coalesce(phone, '')) > 30
   or char_length(coalesce(email, '')) > 254
   or char_length(coalesce(notes, '')) > 2000
   or char_length(color) > 30
   or availability not in ('any','morning','afternoon')
   or (birthday is not null and birthday !~ '^\d{4}-\d{2}-\d{2}$')
   or pg_column_size(tags) > 5000;

select 'services: campos fuera de rango' as problema, id, user_id, name
from public.services
where char_length(name) = 0 or char_length(name) > 120
   or duration <= 0 or duration > 1440
   or price < 0 or price > 100000
   or char_length(color) > 30;

select 'blocks: fecha/horas' as problema, id, user_id, date
from public.blocks
where date !~ '^\d{4}-\d{2}-\d{2}$'
   or start_time !~ '^([01]\d|2[0-3]):[0-5]\d$'
   or end_time !~ '^([01]\d|2[0-3]):[0-5]\d$'
   or end_time <= start_time
   or char_length(reason) > 500;

-- Citas cuya clienta pertenece a OTRO usuario (violaría la FK compuesta del BLOQUE 3).
select 'appointments: clienta de otro usuario' as problema, a.id, a.user_id as cita_user, c.user_id as clienta_user
from public.appointments a
join public.clients c on c.id = a.client_id
where c.user_id <> a.user_id;

-- ----------------------------------------------------------------------------
-- BLOQUE 2 · CHECK constraints (NOT VALID: protegen ya las escrituras nuevas)
--
-- Los límites de tamaño son generosos para el uso real (una nota de 2000
-- caracteres es una página entera) pero impiden que una cuenta hostil meta
-- megabytes por fila e infle el coste de la BBDD.
-- ----------------------------------------------------------------------------

alter table public.appointments
  add constraint appt_id_len      check (char_length(id) between 1 and 64) not valid,
  add constraint appt_date_format check (date ~ '^\d{4}-\d{2}-\d{2}$') not valid,
  add constraint appt_time_format check (time ~ '^([01]\d|2[0-3]):[0-5]\d$') not valid,
  add constraint appt_status_enum check (status in ('confirmed','pending','completed','cancelled','noshow','reschedule')) not valid,
  add constraint appt_price_range check (price >= 0 and price <= 100000) not valid,
  add constraint appt_duration    check (duration > 0 and duration <= 1440) not valid,
  add constraint appt_notes_len   check (char_length(notes) <= 2000) not valid,
  add constraint appt_hist_size   check (pg_column_size(history) <= 50000) not valid,
  add constraint appt_tags_size   check (pg_column_size(tags) <= 5000) not valid,
  add constraint appt_svc_len     check (char_length(service_id) <= 64) not valid;

alter table public.clients
  add constraint cli_id_len       check (char_length(id) between 1 and 64) not valid,
  add constraint cli_name_len     check (char_length(name) between 1 and 120) not valid,
  add constraint cli_phone_len    check (phone is null or char_length(phone) <= 30) not valid,
  add constraint cli_email_len    check (email is null or char_length(email) <= 254) not valid,
  add constraint cli_notes_len    check (notes is null or char_length(notes) <= 2000) not valid,
  add constraint cli_color_len    check (char_length(color) <= 30) not valid,
  add constraint cli_avail_enum   check (availability in ('any','morning','afternoon')) not valid,
  add constraint cli_birthday_fmt check (birthday is null or birthday ~ '^\d{4}-\d{2}-\d{2}$') not valid,
  add constraint cli_repeat_range check (repeat_interval is null or (repeat_interval > 0 and repeat_interval <= 365)) not valid,
  add constraint cli_tags_size    check (pg_column_size(tags) <= 5000) not valid;

alter table public.services
  add constraint svc_id_len       check (char_length(id) between 1 and 64) not valid,
  add constraint svc_name_len     check (char_length(name) between 1 and 120) not valid,
  add constraint svc_duration     check (duration > 0 and duration <= 1440) not valid,
  add constraint svc_price_range  check (price >= 0 and price <= 100000) not valid,
  add constraint svc_color_len    check (char_length(color) <= 30) not valid;

alter table public.blocks
  add constraint blk_id_len       check (char_length(id) between 1 and 64) not valid,
  add constraint blk_date_format  check (date ~ '^\d{4}-\d{2}-\d{2}$') not valid,
  add constraint blk_start_format check (start_time ~ '^([01]\d|2[0-3]):[0-5]\d$') not valid,
  add constraint blk_end_format   check (end_time ~ '^([01]\d|2[0-3]):[0-5]\d$') not valid,
  add constraint blk_range        check (end_time > start_time) not valid,
  add constraint blk_reason_len   check (char_length(reason) <= 500) not valid;

-- config.data guarda horario, plantillas y preferencias: 200 KB es muy holgado.
alter table public.config
  add constraint cfg_data_size    check (pg_column_size(data) <= 200000) not valid;

alter table public.subscriptions
  add constraint sub_status_enum  check (status in ('trialing','active','past_due','canceled')) not valid;

-- Validar también los datos ANTIGUOS (ejecutar cuando el BLOQUE 1 salga vacío).
do $$
declare r record;
begin
  for r in
    select conrelid::regclass::text as tbl, conname
    from pg_constraint
    where connamespace = 'public'::regnamespace and not convalidated and contype = 'c'
  loop
    execute format('alter table %s validate constraint %I;', r.tbl, r.conname);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- BLOQUE 3 · Multi-tenant estricto: ids únicos por usuario y FK compuesta
--
-- Motivo: los ids son TEXT globales; con unique (user_id, id) y la FK compuesta,
-- una cita solo puede referenciar clientas DEL MISMO usuario, y las claves de
-- negocio quedan delimitadas por dueño.
-- ----------------------------------------------------------------------------

alter table public.clients      add constraint clients_user_id_id_key      unique (user_id, id);
alter table public.services     add constraint services_user_id_id_key     unique (user_id, id);
alter table public.appointments add constraint appointments_user_id_id_key unique (user_id, id);
alter table public.blocks       add constraint blocks_user_id_id_key       unique (user_id, id);

-- La FK de citas pasa a compuesta: misma clienta Y mismo dueño.
alter table public.appointments drop constraint if exists appointments_client_id_fkey;
alter table public.appointments
  add constraint appointments_user_client_fkey
  foreign key (user_id, client_id) references public.clients (user_id, id);

-- ----------------------------------------------------------------------------
-- BLOQUE 4 · (OPCIONAL · comentado) RLS de escritura condicionada a suscripción
--
-- HOY el paywall solo existe en el cliente: un usuario cancelado con
-- conocimientos técnicos podría seguir escribiendo con su JWT contra la API
-- REST. Este bloque lo cierra en el motor: SIN suscripción vigente se puede
-- LEER (exportar sus datos, obligación legal y buena práctica) pero NO escribir.
--
-- ⚠️ APLICAR SOLO AL ENCENDER EL COBRO (VITE_BILLING=true en prod). Si se aplica
-- antes, los usuarios cuyo trial de 14 días haya caducado quedarían bloqueados
-- a nivel de BBDD aunque la app no muestre paywall.
--
-- create or replace function public.has_active_subscription()
-- returns boolean
-- language sql stable security definer set search_path = public
-- as $$
--   select exists (
--     select 1 from public.subscriptions s
--     where s.user_id = auth.uid()
--       and (s.status = 'active'
--            or (s.status = 'trialing' and s.trial_end > now())
--            -- Gracia de 7 días en past_due para no bloquear por un fallo de tarjeta puntual:
--            or (s.status = 'past_due' and s.updated_at > now() - interval '7 days'))
--   );
-- $$;
--
-- do $$
-- declare t text;
-- begin
--   foreach t in array array['clients','services','appointments','blocks','config']
--   loop
--     execute format('drop policy if exists %I on public.%I;', t || '_own', t);
--     -- Lectura: siempre (el usuario es dueño de sus datos, pague o no).
--     execute format(
--       'create policy %I on public.%I for select to authenticated using (user_id = auth.uid());',
--       t || '_select_own', t);
--     -- Escritura: solo con suscripción activa o trial vigente.
--     execute format(
--       'create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid() and public.has_active_subscription());',
--       t || '_insert_own', t);
--     execute format(
--       'create policy %I on public.%I for update to authenticated using (user_id = auth.uid() and public.has_active_subscription()) with check (user_id = auth.uid());',
--       t || '_update_own', t);
--     execute format(
--       'create policy %I on public.%I for delete to authenticated using (user_id = auth.uid() and public.has_active_subscription());',
--       t || '_delete_own', t);
--   end loop;
-- end $$;
