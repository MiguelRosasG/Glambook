// Cabeceras CORS compartidas por las Edge Functions. La app (web y WebView de
// Capacitor) llama a estas funciones desde otro origen, así que hay que permitir
// CORS y responder al preflight OPTIONS.
export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Respuesta JSON con CORS. */
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

/**
 * URL de retorno segura para Stripe (success/cancel/return_url). Evita que un
 * `returnTo` arbitrario convierta el flujo de pago en un open redirect: solo se
 * acepta si es http(s) Y pertenece al mismo origen desde el que llama la app
 * (cabecera Origin). En cualquier otro caso se cae al propio Origin.
 */
export function safeReturnUrl(returnTo: unknown, origin: string | null): string {
  if (typeof returnTo === 'string' && returnTo) {
    try {
      const u = new URL(returnTo);
      const httpish = u.protocol === 'https:' || u.protocol === 'http:';
      if (httpish && origin && u.origin === new URL(origin).origin) return returnTo;
    } catch {
      // returnTo no es una URL válida: se ignora.
    }
  }
  return origin ?? '';
}
