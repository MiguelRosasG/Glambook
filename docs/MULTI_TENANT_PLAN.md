# Plan de migración a multi-negocio (login + datos por usuario)

## Cómo arrancar este trabajo (leer primero)

- **Primer corte recomendado (vertical y testeable):** email/contraseña (Google
  al final) + Fase 1 DB (columna `user_id` + RLS por usuario) + gate de sesión +
  namespacing del localStorage. Un trozo de punta a punta antes de añadir más.
- **Seguridad ante todo:** NO ejecutar la migración SQL contra el Supabase de
  producción a la ligera. Probar en un proyecto/entorno de pruebas, o tener
  preparado el paso de "asignarte tus datos actuales" (Fase 2) para no quedarte
  fuera de tu propia cuenta.
- **Ya hay entornos prod/int montados** (modos de Vite): `npm run int` apunta a
  la BBDD de pruebas (`.env.int.local`) y `npm run prod` a la real
  (`.env.production.local`); un chip ámbar avisa cuando estás en int. La
  migración SQL se prueba en el proyecto Supabase de pruebas (int) ANTES de
  tocar prod. Falta que la dueña cree ese proyecto de pruebas y rellene
  `.env.int.local`.
- **Construir detrás de un flag** (ver `src/config/featureFlags.ts`, p. ej.
  `VITE_AUTH`) para poder integrar sin romper la app mono-negocio actual.
- **Estilo de trabajo:** fases pequeñas y verificables, compilando entre cada
  una (`npm run build`), igual que el resto del proyecto. Avisar siempre de los
  pasos manuales que tiene que hacer la dueña (panel de Supabase, Google Cloud).
- **Esfuerzo/modelo sugeridos:** modelo más capaz (Opus) y razonamiento alto en
  el diseño de RLS, la migración de datos y el scoping offline; se puede bajar
  para ediciones mecánicas.


> Estado de partida: app mono-negocio, sin login. Una sola BBDD Supabase con
> tablas compartidas (`clients`, `services`, `appointments`, `blocks`, `config`),
> clave anónima y RLS permisiva (`using(true)`). Offline-first con localStorage.
>
> Objetivo: cada usuario hace login (Google o email) y ve solo los datos de SU
> negocio, **sin** una base de datos por cliente.

## La idea en una frase

Una sola BBDD. Cada fila lleva un dueño (`user_id = auth.uid()`). La seguridad
la garantiza la base de datos con Row Level Security (RLS), no el código.

---

## Fase 0 — Decisiones previas

- [ ] Métodos de login: ¿solo Google? ¿también email/contraseña? (Recomendado:
      empezar por **email/contraseña** porque funciona sin configurar nada
      externo, y añadir Google después.)
- [ ] ¿La app exige login para todo? (En multi-negocio, sí: sin sesión no hay
      datos.)
- [ ] Tu propio `user_id`: lo sabrás tras registrarte una vez con Supabase Auth;
      lo necesitas para asignarte los datos actuales (Fase 2).

---

## Fase 1 — Cambios en la base de datos (SQL en Supabase)

### 1.1 Activar Supabase Auth
En el panel de Supabase → Authentication → Providers:
- [ ] Activar **Email** (inmediato).
- [ ] (Después) Activar **Google** (ver Fase 4).

### 1.2 Añadir `user_id` a cada tabla de datos
`auth.uid()` como valor por defecto hace que cada insert se auto-etiquete con el
usuario logueado, así el código de la app casi no cambia para crear filas.

```sql
-- Repetir para: clients, services, appointments, blocks
alter table public.clients
  add column user_id uuid references auth.users(id) default auth.uid();
alter table public.services
  add column user_id uuid references auth.users(id) default auth.uid();
alter table public.appointments
  add column user_id uuid references auth.users(id) default auth.uid();
alter table public.blocks
  add column user_id uuid references auth.users(id) default auth.uid();

-- Índices para que filtrar por dueño sea rápido
create index if not exists idx_clients_user      on public.clients(user_id);
create index if not exists idx_services_user      on public.services(user_id);
create index if not exists idx_appointments_user  on public.appointments(user_id);
create index if not exists idx_blocks_user        on public.blocks(user_id);
```

### 1.3 La tabla `config` pasa de fila única a una por usuario
Hoy es `id=1` con todo en `data jsonb`. Pasa a una fila por usuario:

```sql
alter table public.config
  add column user_id uuid references auth.users(id) default auth.uid();

-- (tras backfill en Fase 2) una config por usuario:
create unique index if not exists idx_config_user on public.config(user_id);
```

### 1.4 Reemplazar las políticas RLS abiertas por políticas por dueño
Esto es el corazón del aislamiento. Borrar las permisivas y crear las nuevas
(solo para usuarios autenticados).

```sql
-- Ejemplo para clients; repetir para services, appointments, blocks, config.
-- (Ajusta el nombre de la política vieja al que tengas: blocks usa "blocks_all_anon".)
drop policy if exists "clients_all_anon" on public.clients;

create policy "clients_own"
  on public.clients for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
```

Resultado: aunque la app tuviera un bug, el motor impide que un usuario lea o
escriba filas de otro.

---

## Fase 2 — Migrar los datos actuales (no se pierde nada)

Tras registrarte una vez y conocer tu `user_id` (lo ves en Authentication →
Users), asígnate todo lo que ya existe:

```sql
-- Sustituye '<TU_USER_ID>' por tu uuid real.
update public.clients      set user_id = '<TU_USER_ID>' where user_id is null;
update public.services     set user_id = '<TU_USER_ID>' where user_id is null;
update public.appointments set user_id = '<TU_USER_ID>' where user_id is null;
update public.blocks       set user_id = '<TU_USER_ID>' where user_id is null;
update public.config       set user_id = '<TU_USER_ID>' where user_id is null;

-- Y ya con todo asignado, forzar que sea obligatorio en adelante:
alter table public.clients      alter column user_id set not null;
alter table public.services     alter column user_id set not null;
alter table public.appointments alter column user_id set not null;
alter table public.blocks       alter column user_id set not null;
alter table public.config       alter column user_id set not null;
```

---

## Fase 3 — Cambios en la app (código)

### 3.1 Sesión y login
- [ ] Store de auth (`useAuthStore`) que escuche `supabase.auth.onAuthStateChange`
      y exponga `session`/`user`.
- [ ] Pantalla de **Login** (email/contraseña y/o botón de Google).
- [ ] En `App.tsx`: no cargar datos ni montar las rutas hasta que haya sesión;
      si no hay sesión, mostrar Login.
- [ ] Botón de **cerrar sesión** en Ajustes (`supabase.auth.signOut()`), que
      además limpie los stores en memoria.

### 3.2 Aislar el guardado local por usuario
Hoy el localStorage es una sola "caja" (`STORAGE_KEYS.DB`). Si dos cuentas usan
el mismo móvil, se mezclarían.
- [ ] Namespacing por usuario: incluir el `user_id` en la clave, p. ej.
      `glambook_db_<user_id>`. Ver `src/config/storageKeys.ts`,
      `src/services/localStorageService.ts`, `src/store/persistDB.ts`.
      NOTA: `storageKeys.ts` ya separa por ENTORNO (sufijo `_int` etc.); el
      namespacing por usuario se compone encima (entorno + usuario en la clave).
- [ ] Al cerrar sesión, vaciar los stores en memoria (y opcionalmente la caché
      local de ese usuario).

### 3.3 Inserts y consultas
- [ ] Inserts: con `default auth.uid()` en la BBDD, **no hace falta** mandar
      `user_id` desde la app. (Opcional: setearlo explícito por claridad.)
- [ ] Consultas: con RLS, `fetchClients()` y compañía ya devuelven solo lo del
      usuario; **no hay que tocar los queries**. Revisar solo `configService`
      (cambiar `.eq('id', 1)` por `.eq('user_id', uid).maybeSingle()` y el
      `upsert` con `onConflict: 'user_id'`).

### 3.4 Sync
- [ ] El cliente de Supabase ya adjunta el JWT del usuario tras login, así que
      `performFullSync` respeta el aislamiento sin cambios. Solo asegurarse de
      que el sync arranca **después** de tener sesión.

### Archivos que tocan
- `src/config/supabaseClient.ts` (ya vale; auth incluida).
- `src/config/storageKeys.ts`, `src/services/localStorageService.ts`,
  `src/store/persistDB.ts` (namespacing por usuario).
- `src/services/configService.ts` (config por usuario).
- `src/App.tsx` (gate por sesión + carga tras login).
- Nuevos: `src/store/useAuthStore.ts`, pantalla de Login, fila de logout en
  Ajustes.

---

## Fase 4 — Google login en Android (Capacitor)

Lo más quisquilloso, y casi todo es configuración fuera del código:
- [ ] **Google Cloud Console**: crear credenciales OAuth (Web + Android) con el
      package name y el SHA-1 de tu app.
- [ ] **Supabase** → Authentication → Providers → Google: pegar Client ID/Secret.
- [ ] **Deep link / redirect**: registrar un esquema propio (p. ej.
      `com.glambook.app://login-callback`) en `AndroidManifest.xml` (intent-filter)
      y usarlo como `redirectTo` en `supabase.auth.signInWithOAuth({ provider:
      'google', options: { redirectTo } })`, con `@capacitor/browser` para abrir
      el flujo y capturar la vuelta. Usar el flujo **PKCE**.
- [ ] Alternativa: un plugin nativo de Google Sign-In si el deep link da guerra.

> Recomendación: lanzar primero con **email/contraseña** (cero configuración
> externa, funciona en web y Android) y añadir Google cuando el resto esté
> estable.

---

## Orden recomendado de ejecución
1. Fase 1 (SQL: columnas + RLS) en un entorno de pruebas de Supabase.
2. Fase 3 (login email + gate + namespacing local) en la app.
3. Fase 2 (asignarte los datos actuales) cuando vayas a producción.
4. Fase 4 (Google) al final, como mejora.

## Notas y trampas específicas de este proyecto
- La clave anónima **no se quita**: es pública; lo que cambia es que tras login
  las peticiones llevan el JWT del usuario y RLS filtra por él (rol
  `authenticated`).
- `blocks` ya está sincronizado y solo necesita su `user_id` + RLS, igual que el
  resto.
- `config` es el único cambio de forma (de fila única `id=1` a una por usuario).
- Offline-first sigue funcionando: Supabase persiste la sesión; los datos
  cacheados del usuario logueado están disponibles sin red. Solo el **primer**
  login necesita conexión.
- Multi-dispositivo: con login, entrar con tu cuenta en otro móvil recupera tus
  datos automáticamente (resuelve también el caso de los bloqueos).
