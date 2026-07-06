# Checklist de lanzamiento de Glambook

Estado de partida: seguridad, base de datos y backend de prod endurecidos,
desplegados y probados (ver `ESTADO_MULTINEGOCIO.md`). La app ya es publicable.
Lo que queda es sobre todo trámite. Agrupado por bloques.

## 🚀 Bloque 1 — Publicar en Google Play (sin cobro todavía)

- [ ] **Firmar el APK/AAB** en Android Studio con una **keystore de release**.
      GUARDAR la keystore con copia de seguridad: si se pierde, no se puede volver
      a actualizar la app en Play nunca.
- [ ] **Legales**: rellenar los `[corchetes]` de `docs/legal/POLITICA_DE_PRIVACIDAD.md`
      y `TERMINOS_DE_SERVICIO.md`, publicarlos en una URL pública (GitHub Pages,
      dominio propio o Google Sites) y pegar las 2 URLs en `src/config/legal.ts`
      (`LEGAL_URLS`). Luego `npm run build` + `npx cap sync android`. Al pegarlas,
      los enlaces del registro y la sección Legal de Ajustes se activan solos.
- [ ] **Google Play Console**: cuenta de desarrollador (pago único 25 USD).
- [ ] **Ficha de la tienda**: descripción, capturas, categoría, público objetivo,
      cuestionario de **clasificación de contenido**.
- [ ] **Data Safety** (Seguridad de los datos): declarar datos recogidos (email,
      datos de clientas), cifrado en tránsito y opción de borrado. Pegar URL de
      privacidad.
- [ ] **Login con Google en producción**: pantalla de consentimiento con nombre
      "Glambook" + logo; valorar la verificación de Google (quita el aviso "app no
      verificada").

## 💳 Bloque 2 — Activar el cobro (cuando se decida monetizar)

- [ ] Stripe en **modo live**: producto + precio (9,99 €/mes; opcional plan anual).
- [ ] Poner secrets en prod: `STRIPE_SECRET_KEY` (`sk_live_...`), `STRIPE_PRICE_ID`
      (`price_...`), `STRIPE_WEBHOOK_SECRET` (`whsec_...`).
- [ ] Registrar el **webhook** en Stripe apuntando a la Edge Function
      `stripe-webhook` de prod y copiar el `whsec`.
- [ ] `VITE_BILLING=true` en `.env.production` + rebuild + cap sync.
- [ ] Aplicar el **BLOQUE 4** de `docs/migrations/004_hardening.sql` en prod (RLS de
      escritura condicionada a suscripción). Está comentado y listo.
- [ ] Pasar Supabase a **Pro** (backups diarios, sin pausa por inactividad, y
      desbloquea "Leaked password protection" — advertencia pendiente del Advisor).

## ✨ Bloque 3 — Mejoras de producto (no bloquean, suben conversión/enganche)

- [x] **Onboarding inicial** — HECHO. Asistente de primer uso (bienvenida →
      nombre del negocio → servicios → listo) en `src/features/onboarding/`. Se
      muestra solo en el primer arranque (sin servicios y sin haberlo completado),
      guarda en los stores al terminar y marca `dataKeys.onboardingDone()`.
- [ ] **Plan anual** en Stripe (reduce bajas, adelanta caja).
- [ ] **Notificación nocturna** de resumen del día siguiente (crea hábito).
- [ ] Errores de validación en línea por campo (hoy salen como toast).

## Notas de continuidad

- `/android` está en `.gitignore`: si se regenera el proyecto Android, hay que
  volver a poner en el AndroidManifest los `intent-filter` de los deep links
  (`login-callback`, `reset-callback`, `billing-callback`) y `allowBackup=false`.
- Los 2 errores de eslint en `SettingsView` (react-hooks/purity por `Date.now`)
  son preexistentes, no de esta tanda.
