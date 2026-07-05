import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/config/supabaseClient';
import { featureFlags } from '@/config/featureFlags';
import { setUserScope, dataKeys } from '@/config/storageKeys';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { DEFAULT_CONFIG } from '@/types';
import { useClientsStore } from './useClientsStore';
import { useServicesStore } from './useServicesStore';
import { useAppointmentsStore } from './useAppointmentsStore';
import { useBlocksStore } from './useBlocksStore';
import { useConfigStore } from './useConfigStore';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  /** 'loading' mientras se resuelve la sesión; luego authenticated/unauthenticated. */
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  /**
   * True cuando el usuario ha entrado por un enlace de "recuperar contraseña":
   * la app debe mostrar la pantalla de fijar contraseña nueva antes que nada.
   */
  passwordRecovery: boolean;
  /** Arranca la escucha de sesión. Devuelve la función para desuscribirse. */
  init: () => () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  /** Envía el email de recuperación de contraseña. */
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  /** Fija la contraseña nueva (tras entrar por el enlace de recuperación). */
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  /**
   * Borra la cuenta y TODOS sus datos (Edge Function `delete-account` con
   * service_role; el cascade de la BBDD arrastra clientas/citas/config y la
   * suscripción de Stripe se cancela allí). Limpia también la caché local.
   */
  deleteAccount: () => Promise<{ error: string | null }>;
}

/**
 * Vacía SOLO el estado en memoria de los stores de negocio, sin tocar la caché
 * local (cada usuario conserva su localStorage). Se usa al cerrar sesión para
 * que no quede nada del usuario anterior en pantalla. Usa setState directo a
 * propósito: los setters normales (setClients, setConfig...) persisten en
 * localStorage, y aquí NO queremos pisar la caché del usuario que se va.
 */
function clearInMemoryStores(): void {
  useClientsStore.setState({ clients: [] });
  useServicesStore.setState({ services: [] });
  useAppointmentsStore.setState({ appointments: [] });
  useBlocksStore.setState({ blocks: [] });
  useConfigStore.setState({ config: DEFAULT_CONFIG });
}

/**
 * Estado de sesión (multi-negocio). Detrás del flag `authEnabled`:
 * - Si está apagado (modo mono-negocio, prod actual): se entra directo, sin
 *   login, y este store no llama a Supabase Auth.
 * - Si está encendido (int): escucha `onAuthStateChange` y expone la sesión.
 */
export const useAuthStore = create<AuthState>((set) => ({
  // Con el flag apagado se entra directo: nunca hay pantalla de login.
  status: featureFlags.authEnabled ? 'loading' : 'authenticated',
  session: null,
  user: null,
  passwordRecovery: false,

  init: () => {
    if (!featureFlags.authEnabled) {
      // Modo mono-negocio: ya estamos "autenticados", nada que escuchar.
      return () => {};
    }

    // Estado inicial desde la sesión persistida (si la hay), para evitar el
    // parpadeo de mostrar el login un instante antes de saber que hay sesión.
    void supabase.auth.getSession().then(({ data }) => {
      const session = data.session;
      // Fija el scope de localStorage ANTES de que se monte la app y cargue datos.
      setUserScope(session?.user?.id ?? null);
      set({
        session,
        user: session?.user ?? null,
        status: session ? 'authenticated' : 'unauthenticated',
      });
    });

    // Fuente de verdad continua: login, logout, refresco de token, etc.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUserScope(session?.user?.id ?? null);
      set({
        session,
        user: session?.user ?? null,
        status: session ? 'authenticated' : 'unauthenticated',
        // En web, el enlace de "recuperar contraseña" vuelve al origin y
        // supabase-js emite PASSWORD_RECOVERY tras canjear el code.
        ...(event === 'PASSWORD_RECOVERY' ? { passwordRecovery: true } : {}),
      });
    });

    // En Android, el login con Google y la recuperación de contraseña vuelven
    // por deep link: capturamos la URL y completamos la sesión (code, PKCE).
    let removeDeepLink: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      const handle = App.addListener('appUrlOpen', ({ url }) => {
        const isLogin = url.includes('login-callback');
        const isReset = url.includes('reset-callback');
        if (!isLogin && !isReset) return;
        void (async () => {
          try {
            const code = new URL(url).searchParams.get('code');
            if (code) await supabase.auth.exchangeCodeForSession(code);
            if (isReset) set({ passwordRecovery: true });
          } catch (e) {
            console.warn('[useAuthStore] No se pudo completar el acceso por deep link:', e);
          } finally {
            await Browser.close().catch(() => {});
          }
        })();
      });
      removeDeepLink = () => void handle.then((h) => h.remove());
    }

    return () => {
      sub.subscription.unsubscribe();
      removeDeepLink?.();
    };
  },

  signInWithEmail: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    // El cambio de estado lo aplica onAuthStateChange; aquí solo reportamos error.
    return { error: error?.message ?? null };
  },

  signUpWithEmail: async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    // Si el proyecto exige confirmar el email, signUp no devuelve sesión todavía.
    return { error: error?.message ?? null, needsConfirmation: !error && !data.session };
  },

  signInWithGoogle: async () => {
    const native = Capacitor.isNativePlatform();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // En Android volvemos por deep link; en web, al propio origen.
        redirectTo: native ? 'com.glambook.app://login-callback' : window.location.origin,
        // En nativo no dejamos que supabase navegue el WebView: abrimos el
        // navegador del sistema nosotros y capturamos la vuelta por deep link.
        skipBrowserRedirect: native,
      },
    });
    if (error) return { error: error.message };
    // En web, signInWithOAuth ya redirige el navegador a Google.
    if (native && data?.url) await Browser.open({ url: data.url });
    return { error: null };
  },

  resetPassword: async (email) => {
    const native = Capacitor.isNativePlatform();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // El enlace del email vuelve por deep link en Android y al origin en web.
      redirectTo: native ? 'com.glambook.app://reset-callback' : window.location.origin,
    });
    return { error: error?.message ?? null };
  },

  updatePassword: async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) set({ passwordRecovery: false });
    return { error: error?.message ?? null };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    clearInMemoryStores();
    // onAuthStateChange pondrá status='unauthenticated'.
  },

  deleteAccount: async () => {
    const { error } = await supabase.functions.invoke('delete-account');
    if (error) return { error: error.message };
    // Limpiar la caché local del usuario ANTES de perder el scope (signOut lo resetea).
    try {
      localStorage.removeItem(dataKeys.db());
      localStorage.removeItem(dataKeys.dbBackup());
      localStorage.removeItem(dataKeys.syncQueue());
      localStorage.removeItem(dataKeys.welcomeSeen());
    } catch {
      // Si localStorage falla, no bloqueamos el borrado (los datos remotos ya no existen).
    }
    // La sesión del servidor ya no existe (usuario borrado); limpiar la local.
    await supabase.auth.signOut().catch(() => {});
    clearInMemoryStores();
    set({ session: null, user: null, status: 'unauthenticated' });
    return { error: null };
  },
}));
