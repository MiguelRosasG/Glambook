# Estado del proyecto multi-negocio (punto de continuidad)

Léeme primero al retomar en otro chat: resume dónde estamos y qué falta.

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
