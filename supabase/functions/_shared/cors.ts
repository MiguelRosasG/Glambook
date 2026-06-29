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
