/**
 * Flags globales de la app, controladas por variables de entorno (.env.local).
 *
 * Un único sitio para activar/desactivar funcionalidad transversal (sobre todo
 * herramientas de desarrollo) sin tocar el código de las pantallas. Para
 * cambiar un flag: edita .env.local y vuelve a compilar.
 */

/** Interpreta una variable de entorno de texto como booleano ('true'/'1' = sí). */
function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
}

export const featureFlags = {
  /**
   * Muestra las herramientas de desarrollo/prueba (p. ej. el botón de "forzar
   * error" en Ajustes para ver la pantalla de recuperación). Por defecto:
   * encendido en desarrollo (npm run dev) y apagado en producción, salvo que se
   * fije VITE_DEV_TOOLS explícitamente.
   */
  devTools: parseBool(import.meta.env.VITE_DEV_TOOLS as string | undefined, import.meta.env.DEV),

  /**
   * Activa el modo multi-negocio con login (Supabase Auth). Si está apagado, la
   * app funciona en modo mono-negocio sin sesión (comportamiento actual). Se fija
   * por entorno: encendido en int (VITE_AUTH=true), apagado en prod
   * (VITE_AUTH=false). Detrás de este flag van el gate de sesión, el aislamiento
   * de datos por usuario (RLS) y el namespacing del localStorage por usuario.
   */
  authEnabled: parseBool(import.meta.env.VITE_AUTH as string | undefined, false),

  /**
   * Activa la monetización (suscripción + trial + Stripe). Si está apagado, no
   * hay paywall: la app funciona como hasta ahora. Requiere `authEnabled` (sin
   * usuario no hay suscripción). Se fija por entorno: encendido en int
   * (VITE_BILLING=true) para probar, apagado en prod hasta que Stripe esté listo.
   * Detrás de este flag van el gate de suscripción, el Paywall y el Checkout.
   */
  billingEnabled: parseBool(import.meta.env.VITE_BILLING as string | undefined, false),

  /**
   * Entorno activo: 'prod' (BBDD real) o 'int' (BBDD de pruebas). Lo fija cada
   * .env por modo (npm run prod / npm run int). Sirve para mostrar un distintivo
   * y evitar confundir en qué base estás trabajando.
   */
  appEnv: ((import.meta.env.VITE_APP_ENV as string | undefined) ?? 'dev') as 'prod' | 'int' | 'dev',
} as const;

/** True salvo cuando estamos apuntando a la BBDD de producción. */
export const isNonProdEnv = featureFlags.appEnv !== 'prod';
