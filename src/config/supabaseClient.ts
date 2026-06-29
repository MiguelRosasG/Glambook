import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  // No lanzamos un error duro porque la app debe poder arrancar offline-first
  // con los datos en localStorage aunque Supabase no esté configurado todavía.
  console.warn(
    '[supabaseClient] Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. ' +
      'Copia .env.example a .env.local y rellena tus credenciales.',
  );
}

/**
 * Cliente único de Supabase para toda la app.
 * Ningún componente debe importar esto directamente: solo los archivos
 * dentro de src/services/ deben usarlo. Ver README sección "Arquitectura de servicios".
 */
export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    // Persiste la sesión en localStorage (disponible también en el WebView de
    // Capacitor) y refresca el token solo, para que el login sobreviva a
    // reinicios y la app siga usable offline tras el primer login.
    persistSession: true,
    autoRefreshToken: true,
    // PKCE: flujo seguro para OAuth (Google). En web, supabase-js intercambia el
    // code al volver del redirect; en Android lo hacemos a mano con el deep link.
    flowType: 'pkce',
  },
});
