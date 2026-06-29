// Edge Function: página de retorno tras el pago (puente https -> deep link).
//
// Stripe NO admite esquemas personalizados (com.glambook.app://...) como
// success_url/return_url: exige https. En el APK, por tanto, Stripe vuelve a
// ESTA página https, que inmediatamente rebota a la app por el deep link
// `com.glambook.app://billing-callback` (lo captura el intent-filter de Android).
//
// En web no se usa: allí el retorno va directo al origin de la app.
//
// Desplegar SIN verificación de JWT (es una navegación del navegador, sin token):
//   supabase functions deploy billing-return --no-verify-jwt

const DEEP_LINK = 'com.glambook.app://billing-callback';

const HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Volviendo a Glambook…</title>
  <style>
    body { font-family: system-ui, sans-serif; text-align: center; padding: 48px 24px; color: #2b2b2b; }
    a { color: #c9687a; font-weight: 700; text-decoration: none; }
  </style>
</head>
<body>
  <p>Listo. Volviendo a Glambook…</p>
  <p><a href="${DEEP_LINK}">Pulsa aquí si no vuelve solo</a></p>
  <script>
    // Rebote inmediato a la app por el deep link.
    window.location.replace('${DEEP_LINK}');
  </script>
</body>
</html>`;

Deno.serve(() =>
  new Response(HTML, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  }),
);
