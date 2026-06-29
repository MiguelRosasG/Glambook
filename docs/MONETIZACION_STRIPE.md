# Monetización con Stripe (suscripción + trial)

Guía de puesta en marcha del cobro. El **código ya está hecho** (paywall, gate,
Edge Functions, deep links). Lo que queda son pasos manuales en paneles externos
(Stripe, Supabase CLI) que hace la dueña; el asistente no tiene acceso.

Resumen del diseño:
- **Trial de 14 días** automático al registrarse (trigger en BBDD, no se puede
  falsear desde la app). Ver `docs/migrations/002_billing.sql`.
- Tras el trial, **paywall**: hay que suscribirse (9,99 EUR/mes) para entrar.
- Pago por **Stripe Checkout** (se abre en el navegador; en Android vuelve por el
  deep link `com.glambook.app://billing-callback`).
- El estado de pago lo mantiene al día el **webhook de Stripe** (fuente de verdad).
  La app solo lee la tabla `subscriptions` (RLS: cada uno ve solo la suya).
- Todo se prueba primero en **modo test de Stripe** (tarjetas de prueba, sin
  cobros reales). Pasar a live es cambiar las claves.

## Piezas de código (ya hechas)

- `src/config/featureFlags.ts` → flag `billingEnabled` (env `VITE_BILLING`).
- `src/services/billingService.ts` → leer suscripción + abrir Checkout/portal.
- `src/store/useBillingStore.ts` → estado de suscripción.
- `src/features/billing/views/PaywallView.tsx` → pantalla de suscripción.
- `src/App.tsx` → `BillingGate` (muestra paywall si no hay acceso; falla en
  abierto si no hay red, por ser offline-first).
- `supabase/functions/create-checkout`, `billing-portal`, `stripe-webhook`.
- Deep link `billing-callback` en `android/app/src/main/AndroidManifest.xml`.

---

## Pasos manuales (orden recomendado, todo en TEST primero)

### 1. Base de datos
- [ ] Supabase **int** → SQL Editor → ejecutar `docs/migrations/002_billing.sql`.
- [ ] (Cuando esté validado en int) Supabase **prod** → ejecutar el mismo archivo.
      Es aditivo: crea la tabla `subscriptions`, no toca los datos de negocio.

### 2. Cuenta y producto en Stripe (modo TEST)
- [ ] Crear cuenta en Stripe. Dejar el panel en **modo test** (interruptor arriba).
- [ ] Products → **Add product**: nombre "Glambook", precio **recurrente mensual**
      de 9,99 EUR. Copiar el **Price ID** (`price_...`).
- [ ] Developers → API keys → copiar la **Secret key** (`sk_test_...`).

### 3. Secrets en Supabase (para las Edge Functions)
`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase solo. Hay que
fijar los de Stripe:
```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_xxx
supabase secrets set STRIPE_PRICE_ID=price_xxx
# STRIPE_WEBHOOK_SECRET se fija en el paso 5 (lo da Stripe al crear el endpoint).
```

### 4. Desplegar las Edge Functions
Requiere el [Supabase CLI](https://supabase.com/docs/guides/cli) instalado y
`supabase link` al proyecto (primero int, luego prod):
```bash
supabase functions deploy create-checkout
supabase functions deploy billing-portal
supabase functions deploy stripe-webhook --no-verify-jwt
supabase functions deploy billing-return --no-verify-jwt
```
El webhook va con `--no-verify-jwt`: Stripe no manda un JWT de Supabase; la
autenticidad se valida con la firma de Stripe. La `billing-return` también va con
`--no-verify-jwt`: es una página https a la que vuelve el navegador tras el pago
(sin token) y que rebota a la app por el deep link `com.glambook.app://billing-callback`.
Necesaria en el APK porque Stripe no admite esquemas personalizados como URL de
retorno.

### 5. Webhook en Stripe
- [ ] Stripe → Developers → Webhooks → **Add endpoint**.
- [ ] URL: `https://<proyecto>.supabase.co/functions/v1/stripe-webhook`.
- [ ] Eventos a escuchar:
      - `checkout.session.completed`
      - `customer.subscription.created`
      - `customer.subscription.updated`
      - `customer.subscription.deleted`
- [ ] Copiar el **Signing secret** (`whsec_...`) y fijarlo:
      `supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx`
      (y volver a desplegar el webhook si ya estaba: `supabase functions deploy
      stripe-webhook --no-verify-jwt`).

### 6. Probar en int (con `VITE_BILLING=true`)
- [ ] `npm run int`. Registrar una cuenta nueva → debe entrar (trial de 14 días).
- [ ] Forzar el paywall sin esperar 14 días: en el SQL Editor de int,
      `update public.subscriptions set trial_end = now() - interval '1 day'
      where user_id = '<uid>';` y recargar → aparece el Paywall.
- [ ] Pulsar **Suscribirme** → Checkout de Stripe → pagar con la tarjeta de prueba
      `4242 4242 4242 4242` (fecha futura, cualquier CVC).
- [ ] Volver a la app y pulsar "Ya he pagado, actualizar" → debe dar acceso
      (el webhook habrá puesto `status=active`).
- [ ] Probar **Gestionar suscripción** (portal) y cancelar → al refrescar, paywall.

### 7. Pasar a producción (cuando todo funcione en int)
- [ ] Ejecutar `002_billing.sql` en Supabase **prod** (si no se hizo ya).
- [ ] Repetir Stripe en **modo live**: producto/precio live, claves `sk_live_...`,
      webhook con la URL de prod, y `supabase secrets set ...` en el proyecto de
      prod con las claves live.
- [ ] Desplegar las 3 funciones en el proyecto de prod.
- [ ] Poner `VITE_BILLING=true` en `.env.production`, `npm run build`,
      `npx cap sync android`, generar APK.
- [ ] Activar la cuenta de Stripe (verificación del negocio) para cobrar de verdad.

## Notas

- **Política de Google Play:** el pago se gestiona en web (fuera del APK) para
  minimizar el riesgo con la política de Play, que para compras digitales in-app
  suele exigir Google Play Billing. Es el patrón B2B habitual; si Play lo exigiera,
  habría que migrar a Play Billing.
- **Offline-first:** si la app no puede leer el estado (sin red), deja entrar
  (no bloquea a un usuario legítimo sin conexión). Se reevalúa al reconectar.
- **Cambiar de precio** más adelante: crear un Price nuevo en Stripe y actualizar
  `STRIPE_PRICE_ID`. Los precios y planes se modelan dentro de Stripe.
