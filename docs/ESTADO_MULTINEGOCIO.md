# Estado del proyecto multi-negocio (punto de continuidad)

Léeme primero al retomar en otro chat: resume dónde estamos y qué falta.

## Equipo / profesionales (07-07-2026): CÓDIGO HECHO, falta ejecutar 006 en int y prod

Nivel A del multi-empleado (profesionales como RECURSO, sin login propio; el
Nivel B con cuentas y permisos por empleado queda para el futuro, junto con el
cobro por asiento):

- **Ajustes → Equipo**: alta/edición/borrado de profesionales (nombre, color,
  activa). Al borrar avisa de las citas futuras asignadas (no las toca: el id
  queda colgando y la UI deja de mostrarla, mismo patrón que servicios).
- **Citas y bloqueos con profesional**: selector "Profesional" en el formulario
  de cita y "Para quién" en el de bloqueo (solo aparecen si hay equipo).
  `employee_id` null = sin asignar = ocupa a TODO el negocio (un negocio sin
  equipo se comporta exactamente como antes).
- **Solapes POR profesional**: dos citas a la misma hora con distinta
  profesional son válidas. Regla central en `src/utils/employees.ts`
  (`occupiesSameAgenda`); aplicada en el formulario, TimeSlotSelect, el store y
  el formulario de bloqueo.
- **Agenda filtrable**: chips "Todas | ..." bajo el DayStrip (patrón app móvil
  de Fresha). El filtro afecta al timeline (huecos libres DE esa profesional),
  al contador de citas, a "Cancelar día" (solo las suyas) y prerellena la
  profesional al crear cita/bloqueo. Filtro en memoria (useUIStore), no persiste.
- **Estadísticas**: "Ingresos del mes por profesional" (para comisiones), solo
  visible con equipo. El export de gestoría añade columna "Profesional" solo si
  hay equipo (si no, formato idéntico al de siempre).
- **Sync/backup**: tabla `employees` con el trato tolerante de `blocks` (si no
  existe aún, no pisa lo local); incluida en cola offline, restaurar copia y
  reemplazo en nube.

**PASO MANUAL PENDIENTE**: ejecutar `docs/migrations/006_employees.sql` en el
SQL Editor de Supabase, primero en **int** y luego en **prod**, ANTES de usar
esta versión de la app (la app envía `employee_id` en cada upsert de cita y
bloqueo; sin la columna, esos upserts fallan y se quedan encolados hasta que la
migración exista). `docs/schema.sql` ya está actualizado para BBDD nuevas.

## Vista de escritorio (08-07-2026): HECHA (pendiente QA visual final)

Rediseño de pantalla grande (>=1024px, breakpoint lg) dentro del mismo repo,
reutilizando stores/servicios/sync/tipos tal cual. Lo construido:

- **Shell**: Sidebar de navegación (marca, "Nueva cita" fijo, pestañas, Ajustes
  + SyncBadge) sustituye a Header/BottomNav/FAB en lg. Drawers, BottomSheet y
  ConfirmSheet se presentan como modales centrados en lg. Anchos por vista
  (prop `desktopWidth` de AppShell: md/xl/full).
- **Agenda en columnas por profesional** (estilo Fresha): rejilla horaria con
  tarjetas proporcionales a la duración, teñidas del color de la profesional,
  columna "Sin asignar", línea de "ahora", barra de fecha (Hoy/flechas/mes).
  Pinchar hueco prefija hora Y profesional. `useAgendaColumns` + componentes en
  `features/agenda/components/desktop/`.
- **Composiciones de escritorio propias** (mismo patrón `useIsDesktop`, misma
  lógica): Inicio a 2 columnas, Ingresos con fila de KPIs + gráfico + tops,
  Clientes como tabla densa ordenable. `PageHeader` de escritorio por vista.
- **Arreglos que tocan también el móvil** (regla "cero cambios en móvil"
  LEVANTADA por el dueño el 08-07-2026, era solo para la fase de construcción):
  sombra del FAB suavizada (token `--shadow-glam-fab`) y drawers cerrados con
  `opacity-0` (su sombra asomaba como franja oscura sobre el BottomNav; se
  notaba más en Agenda por tener 6 drawers montados).

QA: la cuenta de QA de int es `miguelrosasg09+qadesktop@gmail.com` (int ya NO
exige confirmar email: se desactivó "Confirm email", solo en int). Las
migraciones 006, 007 y 008 están ejecutadas en int y prod.

### Siguientes proyectos acordados (08-07-2026, en este orden)

1. ~~**Vista semana + arrastrar citas**~~ HECHO (08/09-07-2026): conmutador
   Día/Semana, semana con horario real por día (franjas no laborables
   sombreadas), drag & drop con validación de solapes/horario y estirar
   duración. Desde ahora todo se piensa para app Y web.
2. ~~**Tiempo real entre dispositivos**~~ HECHO y verificado (09-07-2026):
   `realtimeService` + `useRealtimeSync` (Supabase Realtime empuja el
   runFullSync existente, debounce 800ms, resync al reconectar). Migración 007
   ejecutada en int y prod.
3. ~~**Reserva online pública**~~ HECHO y verificado en prod (09-07-2026):
   página pública `/reserva/<slug>` sin login (rama por pathname en App.tsx),
   Ajustes → Reserva online (slug autogenerado + copiar enlace, en el jsonb de
   config), Edge Functions `booking-availability` y `booking-create`
   (desplegadas en int Y prod con --no-verify-jwt). La cita entra como
   "Pendiente"; la ficha de clienta se crea/casa por teléfono. SIN cuentas de
   cliente y SIN nada de pagos. Migraciones 008 (índice único del slug) y 009
   (GRANT a service_role: sin él las Edge Functions daban "permission denied
   for table config" en prod y la reserva fallaba) ejecutadas en int y prod.
   `findBusinessBySlug` es tolerante a bookingEnabled texto/booleano y a
   mayúsculas/espacios en el slug. El enlace real para Instagram nace al
   publicar la web (hoy el slug apunta a localhost).
4. Publicar la web en un dominio. Hosting decidido: **Vercel** (`vercel.json`
   con rewrite de SPA ya en el repo). Faltan pasos manuales: importar el repo
   en Vercel, poner las 2 env vars de Supabase prod, y añadir la URL pública a
   las Redirect URLs de Supabase prod + a los orígenes/redirects de Google
   OAuth. Ver orden completo de lanzamiento en la memoria del proyecto.

## Rediseño visual (rama `rediseno-neutro`, en curso a 10-07-2026)

Renovación de estilo inspirada en referencias del dueño (look moderno tipo
Fresha/Booksy). YA HECHO en la rama (no en `main` todavía): paleta neutra +
acento cálido con GRADIENTE (terracota `#d97350→#e59a6b`), tipografía de
sistema, nav flotante en píldora con glass, tarjetas agrupadas, cabecera de
perfil de negocio en Ajustes, pestaña **Negocio** (servicios/equipo/reserva
sacados de Ajustes), bandeja de **solicitudes de reserva** en Inicio + badge,
sidebar como tarjeta flotante, hero y KPIs, tarjetas "dinero" en verde, y un
**selector de color** en Ajustes (Terracota/Rosa/Ámbar/Salvia) que cambia el
acento en vivo (data-accent en :root + tokens que derivan con color-mix).

PENDIENTE del rediseño antes de pasarlo a `main`:
- **Bug móvil**: en algunos modales/drawers, al abrirse en el móvil la parte de
  abajo queda demasiado pegada al borde inferior (falta respetar el safe-area
  inset inferior en el pie del Drawer/BottomSheet). Corregir.
- **Mejora 3**: Inicio como centro de acción con accesos rápidos.
- **QA visual** del resto de vistas en el estilo nuevo (agenda día/semana,
  clientes, ficha, negocio, reserva pública, login, onboarding) en claro/oscuro
  y en las 4 paletas; revisar contraste del texto blanco sobre ámbar/salvia.
- Merge a `main` + regenerar APK final cuando esté redondo.

## Lote de funcionalidades nuevas (rama `rediseno-neutro`, 15-07-2026)

Tras estudiar a la competencia (holagenda), se implementaron en la rama. Todo
el lado app está hecho y compila (`npm run build` OK). Lo que FALTA son pasos de
servidor (migraciones SQL y desplegar Edge Functions) que hay que correr en int
y en prod:

- **Segmentos de cliente automáticos**: VIP, Recurrente, Nuevo, En riesgo,
  Inactivo, No-show. Derivados de las citas (no se guardan). Chips de filtro en
  Clientes y etiquetas en lista/tabla/ficha. Umbrales en
  `src/features/clients/clientSegments.ts`. Sin cambios de BBDD.
- **Ingresos rediseñado**: selector de periodo (Mes/Año/Histórico), titular en
  degradado verde, y datos nuevos (ticket medio, dinero perdido por no-shows en
  €, previsto/pendiente de cobro). Sin cambios de BBDD.
- **Selector de color** en Ajustes: compactado a una fila de puntos.
- **Reglas de reserva** (Ajustes → Negocio → Reserva online): antelación mínima,
  días vista, granularidad de huecos, campo de notas del cliente, y permisos de
  auto-gestión (cancelar/reagendar + límite de horas). Viven en el jsonb de
  config (SIN migración). Se aplican en las Edge Functions de reserva.
- **Horario por empleado** (capa opcional sobre el general): cada profesional
  puede tener su propio horario; null = hereda el del negocio. La reserva online
  solo ofrece sus huecos dentro de su horario. La agenda interna sigue mostrando
  el horario general (la dueña puede colocar citas a mano donde quiera).
  Requiere **migración `010_employee_hours.sql`** (columna `working_hours jsonb`).
- **Oportunidades** (pantalla propia `/oportunidades`): recupera clientes,
  cumpleaños, huecos de hoy y **cubre cancelaciones** (por cada hueco liberado,
  a quién ofrecérselo por WhatsApp). Entrada en el sidebar (escritorio) y en un
  acceso del Inicio (móvil, sin tocar el footer). Sin cambios de BBDD.
- **Auto-gestión de la cita por el cliente** (`/cita/<token>`): quien reserva
  online recibe un enlace para cancelar/reagendar sin llamar. Requiere
  **migración `011_manage_token.sql`** (columna `manage_token` + índice único) y
  la nueva Edge Function `booking-manage`.

### PASOS DE DESPLIEGUE pendientes de este lote (int y prod)
1. Correr en Supabase (int y prod): `docs/migrations/010_employee_hours.sql` y
   `docs/migrations/011_manage_token.sql`. (`docs/schema.sql` ya incluye ambas
   para BBDD nuevas.)
2. Desplegar la Edge Function nueva sin JWT:
   `supabase functions deploy booking-manage --no-verify-jwt`.
3. Re-desplegar las dos que cambiaron (reglas + horario por empleado + marcador
   de nota por prefijo): `supabase functions deploy booking-availability
   --no-verify-jwt` y `supabase functions deploy booking-create --no-verify-jwt`.
4. QA del flujo completo: reservar online → confirma en agenda → abrir el enlace
   `/cita/<token>` y probar cancelar y reagendar; probar una profesional con
   horario propio; probar las reglas (antelación/días/granularidad).

### Retoques pequeños pendientes (opcionales, ofrecidos y en pausa a 09-07-2026)

Ninguno es bloqueante; el dueño no ha decidido aún si los quiere:
- **Enlace de reservas editable**: hoy el slug se autogenera una vez y se
  congela (a propósito, para no romper enlaces publicados). Ofrecido: un campo
  en Ajustes → Reserva online para editarlo a mano, con aviso de que cambiarlo
  rompe los enlaces ya compartidos (patrón Fresha/Booksy).
- **Aviso "termina después del cierre" en la agenda de la dueña**: hoy su
  agenda (TimeSlotSelect) la deja reservar hasta/pasado el cierre a propósito
  (flexibilidad del negocio); solo bloquea solapes. Ofrecido: un aviso NO
  bloqueante cuando una cita termina tras la hora de cierre. (La reserva
  pública sí es estricta: el último hueco deja hueco para la duración entera.)

## Login con Google en el APK de prod (09-07-2026): RESUELTO

El login con Google fallaba en el APK de prod (tras autenticar, Chrome se
quedaba en una URL de localhost con `?code=...` y ERR_CONNECTION_REFUSED). Causa:
al Supabase de prod le FALTABAN los deep links en Authentication → URL
Configuration → Redirect URLs. Se añadieron y quedó arreglado (sin recompilar,
es config de servidor):
- `com.glambook.app://login-callback`
- `com.glambook.app://reset-callback`
- `com.glambook.app://billing-callback`

Recordatorio para la migración a la cuenta nueva y para publicar la web: estas
3 Redirect URLs hay que volver a ponerlas en el Supabase nuevo, y añadir además
la URL web pública (dominio/Vercel) cuando exista. El APK de prod se genera con
`npm run build` + `npx cap sync android` + `gradlew assembleDebug` (JDK de
Android Studio en JAVA_HOME); sale en app/build/outputs/apk/debug/app-debug.apk.

## Notas de monetización y lanzamiento

- **Stripe SÍ es el modelo de ingresos** (suscripción tras trial de 14 días).
  El "no pagos" de días atrás era solo sobre no construir features de pago
  nuevas (p. ej. WhatsApp automático), no sobre el cobro por suscripción, que
  ya está programado. Se enciende en prod al final del lanzamiento (necesita el
  dominio real). Guía: `docs/MONETIZACION_STRIPE.md`.

## Endurecimiento pre-lanzamiento (05-07-2026): CÓDIGO HECHO + DESPLEGADO EN PROD

**Actualización 06-07-2026 — prod endurecido y probado.** Estado de los pasos
manuales (la lista numerada de más abajo queda como referencia histórica):
- ✅ **Esquema de prod**: en vez de la migración 004 se recreó prod desde
  `docs/schema.sql` (prod estaba vacío y le faltaba la tabla `subscriptions`, que
  002_billing nunca se ejecutó allí). schema.sql ya incluye TODO el endurecimiento
  (CHECKs, unique por usuario, FK compuesta) + subscriptions + trigger de trial.
  Por eso en prod NO se ejecuta 004. En int sí se ejecutó 004 (int ya tenía datos).
- ✅ **Edge Functions** desplegadas en int (`vkvokhuhlsproufdrmow`) y prod
  (`gghampoyghxibqculuat`): create-checkout, billing-portal, delete-account,
  stripe-webhook (--no-verify-jwt). Secrets de Stripe NO puestos aún (billing off).
- ✅ **Redirect URL** `com.glambook.app://reset-callback` añadida en int y prod.
- ✅ **Auth prod**: Confirm email ON (verificado: registro manual pide confirmar,
  Google auto-confirma), longitud mínima 8, función `rls_auto_enable` con EXECUTE
  revocado (Advisor). **Leaked password protection: NO se puede en plan Free**
  (requiere Pro) → queda pendiente para cuando se pase a Pro; el Advisor lo seguirá
  marcando hasta entonces (no es bloqueante).
- ✅ **Probado en local (npm run prod)**: registro+confirmación, recuperar
  contraseña y eliminar cuenta funcionan.
- ⏳ **Pendiente**: firmar el APK en Android Studio (el `npm run build` +
  `npx cap sync android` ya está hecho, el proyecto Android tiene el código nuevo;
  solo falta Generate Signed Bundle/APK con la keystore).
- 📝 **Legales redactados** (borrador) en `docs/legal/POLITICA_DE_PRIVACIDAD.md` y
  `TERMINOS_DE_SERVICIO.md`: adaptados a Glambook (Supabase UE, Stripe, Google,
  borrado de cuenta). Falta rellenar los `[corchetes]` (nombre/NIF/dirección/email/
  ciudad) y publicarlos en una URL pública — solo necesario al publicar en Google
  Play o cuando entren usuarios reales. Se dejó para más adelante a propósito.
- 🔗 **Enlaces legales cableados en la app**: línea de consentimiento en el
  registro ("Al continuar aceptas los Términos y la Política de Privacidad") y
  sección "Legal" en Ajustes. Ambos leen de `src/config/legal.ts` (`LEGAL_URLS`,
  ahora vacío). Al pegar las 2 URLs publicadas ahí, los enlaces se activan solos:
  en el registro pasan de texto a enlace y la sección Legal de Ajustes aparece.

Auditoría de seguridad completa + mejoras aplicadas en código. Lo que cambió:

- **Recuperar contraseña**: enlace "¿Has olvidado tu contraseña?" en el login,
  pantalla nueva `ResetPasswordView` y deep link `com.glambook.app://reset-callback`
  (intent-filter añadido al AndroidManifest; recordar si se regenera /android).
- **Eliminar cuenta** (obligatorio para Google Play y RGPD): fila en Ajustes →
  Cuenta con doble confirmación + Edge Function nueva `delete-account` (cancela
  la suscripción de Stripe si existe y borra auth.users; el cascade arrastra todo).
- **`docs/migrations/004_hardening.sql`** (PENDIENTE DE EJECUTAR en int y prod):
  CHECKs de formato/rango/tamaño en todas las tablas (última línea de defensa
  contra datos malformados o abuso de almacenamiento vía API REST), unique
  (user_id, id) y FK compuesta de citas → clientas (mismo dueño). `schema.sql`
  actualizado igual para BBDD nuevas. El BLOQUE 4 (RLS de escritura condicionada
  a suscripción) va comentado: aplicar SOLO al encender VITE_BILLING en prod.
- **Edge Functions Stripe endurecidas**: webhook re-consulta a Stripe el estado
  actual (eventos fuera de orden ya no pisan estado nuevo), vínculo user→customer
  por `upsert` (si el trigger de alta hubiera fallado, un update era no-op y el
  usuario pagaba sin activarse), y `returnTo` validado contra el Origin (evita
  open redirect). REDESPLEGAR las 3 funciones + desplegar `delete-account`.
- **Release seguro**: `webContentsDebuggingEnabled` ya NO va a true en el APK
  (solo con `CAP_WEB_DEBUG=true` al hacer cap sync); `android:allowBackup=false`;
  `VITE_DEV_TOOLS=false` fijado en `.env.production` (antes, el `true` de
  `.env.local` se colaba en el build de prod).
- **Cola offline**: los rechazos permanentes del motor (CHECK/FK/RLS) se
  descartan en vez de reintentarse para siempre (badge en rojo perpetuo).
- **Restaurar copia**: validación registro a registro (descarta malformados y
  citas huérfanas, avisa de cuántos) en vez de tragarse cualquier JSON.
- **Fuentes autohospedadas** (@fontsource): fuera Google Fonts, tipografía
  disponible offline. Splash arreglado ("G", ya no la "N" heredada).
- Paywall: línea de "tus datos siguen a salvo" para quitar miedo a suscribirse.

Pasos manuales pendientes de este endurecimiento (además de los de abajo):
1. Ejecutar `004_hardening.sql` en int → probar app → ejecutar en prod
   (BLOQUE 1 de detección primero; el 4 se queda para el lanzamiento del cobro).
2. `supabase functions deploy create-checkout billing-portal delete-account` y
   `supabase functions deploy stripe-webhook --no-verify-jwt` (en int y prod).
3. Supabase prod → Authentication → URL Configuration → Redirect URLs: añadir
   `com.glambook.app://reset-callback` (y verificar `login-callback`).
4. Panel Supabase prod: Confirm email ON, Leaked password protection ON,
   longitud mínima de contraseña 8, revisar Advisors → Security.
5. Política de privacidad + términos (RGPD; los exige también Google Play).
6. Regenerar APK: `npm run build` + `npx cap sync android` (SIN CAP_WEB_DEBUG).

## Estado: CUTOVER HECHO. Prod ya en multi-negocio con login

Cutover a producción realizado (25-06-2026) por el camino simplificado (prod no
tenía datos reales):

- Auth configurado en el Supabase de prod (Email + Google).
- `docs/schema.sql` ejecutado en prod: tablas recreadas en multi-negocio con
  `user_id` + RLS + `on delete cascade`.
- `VITE_AUTH=true` en `.env.production`; `npm run build` y `npx cap sync android`
  OK; `intent-filter` del deep link de Google verificado en el manifest.
- **Validado en local** (modo prod con login). Falta solo generar/instalar el APK
  de release (ver "Qué falta").

Antecedente: login multi-negocio probado antes en el entorno de pruebas (int),
detrás del flag `VITE_AUTH`:

- Login con **email/contraseña** y con **Google** (OAuth).
- **Datos aislados por usuario** con RLS (cada cuenta ve solo lo suyo). RLS
  verificado activo en las 5 tablas.
- Gate de sesión en `App.tsx`; pantalla de **login minimalista** (botón Google +
  ojo de contraseña); al entrar se empieza siempre en Inicio.
- **localStorage separado por usuario** (clave = entorno + `_u_<user_id>`).
- **config por usuario** (PK `user_id`, sin columna `id`).
- **Restaurar copia = reemplazo real** (borra en la nube lo que no está en la
  copia, acotado por RLS).
- Probado en **navegador** y en **APK Android** (deep link
  `com.glambook.app://login-callback`).

**Producción: ahora multi-negocio con login** (`VITE_AUTH=true`). El cutover ya se
hizo; el guion de migración en sitio (`docs/CUTOVER_PROD.md` + `001_multitenant.sql`)
queda solo como referencia por si algún día hay datos reales que preservar.

## Qué falta

1. ~~**Cutover a producción.**~~ **HECHO** (25-06-2026, validado en local). Queda
   pendiente generar e instalar el **APK de prod** y, para distribuir, firmarlo
   con clave de release (ver punto 2).
1b. **Monetización (Stripe) — CÓDIGO HECHO, falta puesta en marcha.** Trial de
   14 días + paywall + Checkout/portal de Stripe + webhook, todo detrás del flag
   `VITE_BILLING` (encendido en int, apagado en prod). Falta lo manual: ejecutar
   `docs/migrations/002_billing.sql`, crear cuenta/producto en Stripe, fijar
   secrets y desplegar las Edge Functions. Guía paso a paso en
   `docs/MONETIZACION_STRIPE.md`. Probar primero en int (modo test de Stripe).
2. **Google para el lanzamiento:**
   - Marca de la pantalla de consentimiento: nombre **Glambook** + logo
     (Google Cloud → Google Auth Platform → "Información de la marca"). Se puede
     hacer ya y mejora la pantalla al instante.
   - **Verificación de Google** (quita el aviso "app no verificada"): trámite de
     lanzamiento.
   - **Firmar el APK/AAB** para distribuir (p. ej. Google Play): trámite de
     lanzamiento.
3. ~~Decidir el `ON DELETE` del FK `user_id`.~~ **HECHO:** `on delete cascade` en
   `docs/schema.sql` (borrar la cuenta de Auth borra todos sus datos). Cada
   usuario = un negocio; al darse de baja, sus datos se van con la cuenta.

## Documentos clave

- `docs/CUTOVER_PROD.md` — guion de paso a producción (lo más importante).
- `docs/migrations/001_multitenant.sql` — migración EN SITIO (Bloque 1 idempotente
  + Bloque 2 backfill con hueco de uuid).
- `docs/schema.sql` — esquema multi-negocio para crear una BBDD desde cero.
- `docs/MULTI_TENANT_PLAN.md` — plan original por fases.
- `docs/NEGOCIO_COSTES_PRECIOS.md` — negocio: costes (~27 EUR/mes), infraestructura
  (Free vs Pro), precios (entrada 9,99 EUR) y qué falta para cobrar (cutover →
  planes+trial → Stripe). El cutover es el bloqueante nº1 para monetizar.

## Entornos y build

- `npm run int` — app en local contra BBDD de pruebas (login ON).
- `npm run prod` — app en local contra BBDD real (login OFF, mono-negocio).
- `npm run build` — type-check + build de producción (verificación). NO usar
  `tsc --noEmit` a secas.
- APK de pruebas: `npm run build:int` + `npx cap sync android` + Android Studio.
  (`npm run build` sin `:int` = modo prod = sin login.)
- Flag: `VITE_AUTH` (true en `.env.int`, false en `.env.production`).

### Cambio nativo de Android a conservar

El login con Google y la vuelta del pago de Stripe en Android usan deep links, que
requieren sus `intent-filter` en `android/app/src/main/AndroidManifest.xml`
(esquema `com.glambook.app`, hosts `login-callback` y `billing-callback`). OJO: la
carpeta `/android` está en `.gitignore` (se considera regenerable). Si alguna vez
se regenera el proyecto Android (`npx cap add android`), hay que **volver a añadir
esos dos `intent-filter`** o el login con Google y el retorno del pago en el APK
dejarán de funcionar.

## Reglas de trabajo

- Trabajar siempre contra **int**; no tocar prod ni `.env.production.local` sin
  pedirlo explícitamente.
- Compilar (`npm run build`) entre cambios.
- Avisar de los pasos manuales del panel de Supabase / Google Cloud (los hace la
  dueña; el asistente no tiene acceso).
