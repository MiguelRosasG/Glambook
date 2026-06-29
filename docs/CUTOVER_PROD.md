# Guion de cutover a producción (mono-negocio → multi-negocio con login)

Pasar la app real de "sin login" a "con login y datos por usuario", **sin perder
datos**. Esto NO está hecho todavía: es el guion para cuando se decida. Hacerlo
con calma, en un rato sin uso, y siguiendo el orden tal cual.

> Recomendación: hacerlo juntos paso a paso. Cada paso tiene su verificación.

## ⚡ ATAJO si prod NO tiene datos reales (caso actual)

Si los datos de prod son 100% de prueba (ningún negocio la usa todavía), **no hay
nada que migrar** y este guion en sitio sobra. Camino simplificado:

1. Backup rápido por si acaso (Paso 0, opcional aquí).
2. Configurar Auth en el Supabase de prod (Paso 1).
3. Supabase prod → SQL Editor → ejecutar **`docs/schema.sql`** entero. Borra y
   recrea las tablas ya en multi-negocio (`user_id` + RLS + `on delete cascade`).
4. Poner `VITE_AUTH=true` en `.env.production`, `npm run build`, `npx cap sync
   android` y generar el APK de prod.
5. La dueña se registra normal en la app (su primer guardado etiqueta sus datos
   solo, vía `default auth.uid()`). No hace falta crear cuenta ni copiar UID.

El resto de este documento (Pasos 2-6, migración en sitio con `001_multitenant.sql`)
queda como **referencia** para el día que prod sí tenga datos reales que preservar.

## Principios de seguridad

- **Nunca se borran datos de clientas/servicios/citas.** La migración solo
  AÑADE una columna de dueño (`user_id`) y ASIGNA el dueño. No hay ningún
  `delete` de datos de negocio.
- **Los datos viven en la nube (Supabase), no en el móvil.** Aunque cambie la
  app o el teléfono, los datos están en la BBDD y vuelven al iniciar sesión.
- **Backups antes de tocar nada.** Red de seguridad doble (JSON de la app + BBDD).
- **Ventana de mantenimiento corta.** Durante la migración la app vieja deja de
  funcionar unos minutos (se cambia la seguridad de la BBDD). Elegir un momento
  sin uso. Para un negocio de una persona: ~15-30 min.
- **Reversible.** La migración es no destructiva para los datos de negocio; al
  final hay un plan de rollback.

## Decisión previa

- **Método de login del dueño del negocio actual.** Todos los datos que ya
  existen se asignan a UNA cuenta (la dueña). Lo más simple y determinista:
  **crear esa cuenta por email** desde el panel (Paso 3). Si la dueña prefiere
  entrar con **Google**, avísame y ajustamos el orden (hay que iniciar sesión
  con Google una vez para generar su id antes de asignar los datos).

---

## Paso 0 — Copia de seguridad (lo más importante)

- [ ] En la app actual (prod): **Ajustes → Copia de seguridad** → guardar el
      JSON en sitio seguro. Contiene TODOS los datos. Es la red principal.
- [ ] (Opcional) **Ajustes → Exportar clientes** (CSV).
- [ ] (Si el plan de Supabase lo permite) Database → Backups → backup manual.
- [ ] Apuntar los **recuentos actuales** para verificar después. En el SQL Editor
      de prod:

```sql
select
  (select count(*) from public.clients)      as clientes,
  (select count(*) from public.services)     as servicios,
  (select count(*) from public.appointments) as citas,
  (select count(*) from public.blocks)       as bloqueos;
```

Anota esos números.

## Paso 1 — Configurar Auth en el proyecto Supabase de PROD

Prod es un proyecto Supabase **distinto** a int: hay que repetir aquí la config
de proveedores (no se hereda de int).

- [ ] Authentication → Providers → **Email = ON**, **Confirm email = ON** (en
      prod sí conviene verificar el email).
- [ ] (Si se quiere Google en prod)
  - En **Google Cloud**, en el cliente OAuth Web ya creado, añadir a "URIs de
    redirección autorizados" la callback de **prod**:
    `https://<proyecto-prod>.supabase.co/auth/v1/callback`.
  - En **Supabase prod** → Providers → Google → pegar Client ID + Secret.
  - Authentication → URL Configuration → **Redirect URLs** → añadir
    `com.glambook.app://login-callback`.
  - **Marca de la pantalla de consentimiento** (Google Cloud → Google Auth
    Platform → "Información de la marca"): poner **Nombre de la app = Glambook**,
    email de soporte y **logo**. Así Google muestra "Glambook quiere acceder..."
    con tu logo en vez de la URL del proyecto. Es config del proyecto de Google
    (vale para int y prod) y se puede hacer ya.
- [ ] **Endurecer seguridad** (Auth settings):
  - **Leaked password protection = ON**.
  - **Minimum password length = 8** (o más).
- [ ] **Verificación y firma (para el lanzamiento real):**
  - **Verificación de Google**: enviar la app a revisión para quitar el aviso
    "Google no ha verificado esta app" a todos los usuarios. Con permisos básicos
    (email/perfil) es más ligera, pero es un proceso y puede tardar días.
  - **APK/AAB firmado**: firmar la app con una clave de release para distribuir
    (p. ej. en Google Play). Es distinto de OAuth: es lo que hace la app
    publicable y con identidad estable.

## Paso 2 — Ventana de mantenimiento

A partir del Paso 4 la app vieja deja de funcionar hasta terminar (cambia la
seguridad de la BBDD). Elegir un rato tranquilo y no editar datos durante el
proceso.

## Paso 3 — Crear la cuenta de la dueña en PROD (y su id)

- [ ] Supabase prod → Authentication → **Users → Add user → Create new user** →
      email de la dueña + contraseña + **Auto Confirm User** → Create.
- [ ] Copiar su **User UID** (Authentication → Users). Ese id es el dueño al que
      se asignan TODOS los datos actuales.

## Paso 4 — Migrar la BBDD de PROD (no se borra nada)

- [ ] Supabase prod → SQL Editor → ejecutar el **BLOQUE 1** de
      `docs/migrations/001_multitenant.sql` (añade `user_id` + índices + RLS por
      dueño). Tras esto, los datos quedan temporalmente "sin dueño" y ocultos
      (NO borrados).
- [ ] Ejecutar el **BLOQUE 2** del mismo archivo, poniendo el **UID** del Paso 3
      en `'PEGA_AQUI_TU_UID'`. Esto asigna todos los datos a la cuenta de la
      dueña y hace `user_id` obligatorio. Tras esto, los datos vuelven a verse,
      ya como suyos.
- [ ] **Verificar recuentos** (misma query del Paso 0): deben **coincidir** con
      los de antes. Si coinciden, no se ha perdido nada.

## Paso 5 — Activar el login en la app de PROD

- [ ] Poner `VITE_AUTH=true` en `.env.production`.
- [ ] Reconstruir y empaquetar: `npm run build` → `npx cap sync android` →
      generar el APK de prod en Android Studio.
- [ ] Instalar el APK nuevo en el móvil de la dueña (se actualiza sobre el viejo;
      el id de app es el mismo, `com.glambook.app`).

## Paso 6 — Verificación (antes de darlo por bueno)

- [ ] Iniciar sesión con la cuenta de la dueña.
- [ ] Comprobar que están **TODAS** las clientas, servicios y citas (comparar con
      los recuentos del Paso 0 y con el backup JSON).
- [ ] Crear una clienta de prueba y borrarla: confirma que guarda y sincroniza.
- [ ] (Aislamiento) Crear una segunda cuenta distinta y confirmar que **no ve**
      los datos de la dueña. Luego borrar esa cuenta de prueba.
- [ ] Guardar el backup JSON unas semanas por si acaso.

---

## Si algo va mal (rollback)

Los datos de clientas/servicios/citas **no se han borrado** en ningún paso:
siguen en la BBDD. Para volver temporalmente a la app vieja mientras se revisa:

1. Dejar `VITE_AUTH=false` en `.env.production` (la app vuelve a modo mono-negocio).
2. Restaurar las políticas abiertas anteriores en el SQL Editor de prod:

```sql
do $$
declare t text;
begin
  foreach t in array array['clients','services','appointments','blocks','config']
  loop
    execute format('drop policy if exists %I on public.%I;', t || '_own', t);
    execute format('drop policy if exists %I on public.%I;', t || '_all_anon', t);
    execute format('create policy %I on public.%I for all to anon, authenticated using (true) with check (true);', t || '_all_anon', t);
    execute format('grant all on table public.%I to anon, authenticated;', t);
  end loop;
end $$;
```

Nota: la tabla `config` cambió de forma (de `id=1` a una fila por usuario). Es
solo configuración del negocio (no datos de clientas) y está en el backup; si
hace falta revertir su forma exacta, se hace en el momento. Y siempre queda el
**backup JSON** para restaurar desde la propia app.

## Buenas prácticas tras el cutover (app profesional)

- **Backups automáticos de Supabase:** en producción con clientes reales, valorar
  el plan **Supabase Pro** (backups diarios y point-in-time recovery). En plan
  gratis los backups son limitados.
- **Mantener la copia de seguridad de la app** (Ajustes → Copia) como red de
  usuario, y animar a hacerla periódicamente.
- **No meter nunca** la `service_role key` en la app (solo la `anon`).
- Revisar el **Advisors → Security** de Supabase prod de vez en cuando.

## Por qué no se pierden datos (resumen para tu tranquilidad)

- Los datos viven en Supabase (la nube). La migración solo **etiqueta** quién es
  el dueño; **nunca borra** clientas, servicios ni citas.
- La app nueva, al iniciar sesión, **baja los datos de la nube**. Cambiar de
  móvil o reinstalar no los pierde: entras con tu cuenta y ahí están.
- El **backup JSON** del Paso 0 es una red extra por si acaso.
