# Checklist de lanzamiento de Glambook

Estado de partida: seguridad, base de datos y backend de prod endurecidos,
desplegados y probados (ver `ESTADO_MULTINEGOCIO.md`). La app ya es publicable.
Lo que queda es sobre todo trámite. Agrupado por bloques.

## 🚀 Bloque 1 — Publicar en Google Play (sin cobro todavía)

- [x] **Icono de Glambook** — HECHO (07-07-2026). "G" geométrica sobre degradado
      rosa: PWA (`public/icon-*.png`), mipmaps Android (todas las densidades +
      adaptativos) y splash nativo regenerados con `@capacitor/assets`. Fuente:
      `scripts/make-icon.mjs` (regenerar con `node scripts/make-icon.mjs` +
      `npx @capacitor/assets generate --android --iconBackgroundColor "#c9687a"`).
      El icono 1024 para la ficha de Play está en `resources/icon.png`.
- [x] **Landing page** — HECHA (borrador en `/landing`): portada + privacidad +
      términos en HTML, con README de despliegue (Vercel/Netlify/GitHub Pages).
- [x] **Textos de la ficha de Play** — HECHOS en `docs/PLAY_STORE_FICHA.md`:
      nombre, descripciones, guion de capturas, clasificación y Data Safety.
- [ ] **Publicar la landing**: rellenar los `[corchetes]` de
      `landing/privacidad.html` y `landing/terminos.html`, desplegar (ver
      `landing/README.md`) y pegar las 2 URLs en `src/config/legal.ts`
      (`LEGAL_URLS`) → `npm run build` + `npx cap sync android`.
- [ ] **Firmar el APK/AAB** en Android Studio con una **keystore de release**.
      GUARDAR la keystore con copia de seguridad: si se pierde, no se puede volver
      a actualizar la app en Play nunca.
- [ ] **Google Play Console**: cuenta de desarrollador (pago único 25 USD).
- [ ] **Ficha de la tienda**: pegar los textos de `PLAY_STORE_FICHA.md`, hacer
      las capturas (guion en ese doc) y completar clasificación + Data Safety.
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
- [x] **Bloqueos recurrentes** — HECHO (07-07-2026). Repetición "cada día" o por
      días de la semana; migración `005_recurring_blocks.sql` PENDIENTE de
      ejecutar en int y prod.
- [x] **Export ingresos para gestoría** — HECHO (07-07-2026). Tarjeta "Para tu
      gestoría" en Estadísticas: CSV del trimestre (citas completadas + total,
      separador ';' para Excel-ES).
- [ ] **Plan anual** en Stripe (reduce bajas, adelanta caja).
- [ ] **Notificación nocturna** de resumen del día siguiente (crea hábito).
- [ ] Errores de validación en línea por campo (hoy salen como toast).

## Notas de continuidad

- `/android` está en `.gitignore`: si se regenera el proyecto Android, hay que
  volver a poner en el AndroidManifest los `intent-filter` de los deep links
  (`login-callback`, `reset-callback`, `billing-callback`) y `allowBackup=false`.
- Los 2 errores de eslint en `SettingsView` (react-hooks/purity por `Date.now`)
  son preexistentes, no de esta tanda.
