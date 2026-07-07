# Landing de Glambook

Página pública de la app: portada + política de privacidad + términos. Estática,
sin dependencias; se sirve tal cual.

## Antes de publicar

1. Rellenar los `[corchetes]` en `privacidad.html` y `terminos.html`
   (nombre/razón social, NIF, dirección, email, ciudad y fecha).
2. Cuando la app esté en Google Play, cambiar los botones "Próximamente en
   Google Play" de `index.html` por el enlace real de la ficha.

## Cómo publicarla (elige UNA opción)

**Opción A — Vercel (recomendada, 2 minutos):**
1. https://vercel.com → Add New → Project → arrastra la carpeta `landing/`
   (o `npx vercel landing --prod` desde la raíz del repo).
2. Te da una URL tipo `https://glambook.vercel.app`. Con dominio propio:
   Settings → Domains.

**Opción B — Netlify Drop:** https://app.netlify.com/drop → arrastrar la
carpeta `landing/`. Listo.

**Opción C — GitHub Pages:** repo nuevo (p. ej. `glambook-web`) con el
contenido de `landing/` en la raíz → Settings → Pages → Deploy from branch.
OJO: no actives Pages en el repo de la app (publicaría docs internos).

## Después de publicar

1. Copiar las URLs finales, p. ej.:
   - `https://<tu-dominio>/privacidad.html`
   - `https://<tu-dominio>/terminos.html`
2. Pegarlas en `src/config/legal.ts` (`LEGAL_URLS`) → `npm run build` +
   `npx cap sync android`. Los enlaces del registro y la sección Legal de
   Ajustes se activan solos.
3. Usar la URL de privacidad en Google Play Console (Contenido de la app →
   Política de privacidad, y en el formulario Data Safety).
