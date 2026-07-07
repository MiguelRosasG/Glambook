import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { AppRouter } from './routes/AppRouter';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { EnvBadge } from '@/components/EnvBadge';
import { ToastStack, ConfirmSheet } from '@/components/ui';
import LoginView from '@/features/auth/views/LoginView';
import ResetPasswordView from '@/features/auth/views/ResetPasswordView';
import OnboardingWizard from '@/features/onboarding/OnboardingWizard';
import PaywallView from '@/features/billing/views/PaywallView';
import { WelcomeTrialModal } from '@/features/billing/components/WelcomeTrialModal';
import { useSyncQueue, useNotificationScheduler } from '@/hooks';
import { featureFlags } from '@/config/featureFlags';
import { useUIStore } from '@/store/useUIStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useBillingStore, selectHasAccess } from '@/store/useBillingStore';
import { loadInitialDB } from '@/store/persistDB';
import { dataKeys } from '@/config/storageKeys';
import { snapshotLocalDB } from '@/services/localStorageService';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useBlocksStore } from '@/store/useBlocksStore';
import { useConfigStore } from '@/store/useConfigStore';

/** Oculta la pantalla de carga definida en index.html. Idempotente. */
function hideAppSplash(): void {
  const splash = document.getElementById('app-splash');
  if (splash) {
    splash.classList.add('hide');
    setTimeout(() => splash.remove(), 400);
  }
}

/**
 * App ya autenticada (o modo mono-negocio sin login). Carga el DB local en los
 * stores antes del primer render de pantalla (usable offline desde el primer
 * frame), dispara el sync en segundo plano y monta las rutas.
 *
 * Se monta con `key={userId}` desde el gate: al cambiar de usuario se reinicia
 * limpiamente y recarga la caché local del nuevo usuario.
 */
function AuthenticatedApp() {
  const navigate = useNavigate();
  // Onboarding de primer uso: mostrar si no hay servicios y no se completó antes.
  // Se calcula en el inicializador (una vez, en el montaje) para no hacer setState
  // dentro del efecto. loadInitialDB solo lee localStorage, es barato.
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      if (localStorage.getItem(dataKeys.onboardingDone()) === '1') return false;
      return loadInitialDB().services.length === 0;
    } catch {
      return false; // ante la duda, no interrumpir con el asistente.
    }
  });

  useEffect(() => {
    // Al entrar (login o arranque) empezar siempre en el Inicio. Sin esto, si
    // cerraste sesión desde Ajustes, al volver a entrar caerías otra vez en
    // Ajustes. Va en este efecto de montaje (deps []): si dependiera de
    // `navigate`, se re-ejecutaría en CADA navegación y bloquearía cambiar de
    // pestaña (te devolvería siempre al Inicio).
    navigate('/', { replace: true });

    const db = loadInitialDB();
    useClientsStore.getState().setClients(db.clients);
    useServicesStore.getState().setServices(db.services);
    useEmployeesStore.getState().setEmployees(db.employees);
    useAppointmentsStore.getState().setAppointments(db.appointments);
    useBlocksStore.getState().setBlocks(db.blocks);
    useConfigStore.getState().setConfig(db.config);

    // Copia "último estado bueno" tras una carga correcta (red de seguridad).
    snapshotLocalDB();

    // Datos locales ya en los stores: la primera pantalla puede pintarse.
    hideAppSplash();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useSyncQueue();
  useNotificationScheduler();

  return (
    <>
      <AppRouter />
      <WelcomeTrialModal />
      {showOnboarding && <OnboardingWizard onDone={() => setShowOnboarding(false)} />}
    </>
  );
}

/**
 * Gate de suscripción. Entre "autenticado" y la app: carga el estado de
 * suscripción del usuario y, si no tiene acceso (trial caducado / sin suscripción
 * / pago fallido), muestra el Paywall en vez de la app.
 *
 * Política offline-first: si NO se puede leer el estado (sin red, error), se
 * FALLA EN ABIERTO (se deja entrar). La app debe funcionar offline; no bloqueamos
 * a un usuario legítimo por un fallo de red. El estado se reevalúa al reconectar.
 *
 * Solo actúa con el flag `billingEnabled`; si está apagado, deja pasar siempre.
 */
function BillingGate({ userId, children }: { userId: string | null; children: ReactNode }) {
  const status = useBillingStore((s) => s.status);
  const hasAccess = useBillingStore(selectHasAccess);

  // Carga la suscripción al entrar y cuando cambia de usuario.
  useEffect(() => {
    void useBillingStore.getState().refresh();
  }, [userId]);

  // Vuelta del Checkout/portal de Stripe (deep link en nativo): refrescar estado.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      if (!url.includes('billing-callback')) return;
      void useBillingStore.getState().refresh();
      void Browser.close().catch(() => {});
    });
    return () => void handle.then((h) => h.remove());
  }, []);

  // Mientras se resuelve por primera vez, mantener el splash (sin parpadeo).
  if (status === 'loading') return null;

  // Bloqueado solo si SABEMOS que no tiene acceso. En error fallamos en abierto.
  if (status === 'ready' && !hasAccess) {
    hideAppSplash();
    return <PaywallView />;
  }

  return <>{children}</>;
}

/**
 * Punto de entrada. Responsabilidades:
 * 1. Arrancar la escucha de sesión (useAuthStore) y decidir qué montar según el
 *    estado: cargando -> splash; sin sesión -> Login; con sesión -> la app.
 *    Con el flag de auth apagado se entra directo (status inicial authenticated).
 * 2. Aplicar el tema guardado (también en la pantalla de login).
 */
function App() {
  const status = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const passwordRecovery = useAuthStore((s) => s.passwordRecovery);
  const theme = useUIStore((s) => s.theme);

  // Escucha de sesión: una sola vez. init() devuelve su propia limpieza.
  useEffect(() => useAuthStore.getState().init(), []);

  // Aplica la clase .dark al <html> según el tema guardado/sistema.
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Sin sesión: ocultar el splash para que se vea el login. (Con sesión lo
  // oculta AuthenticatedApp tras cargar los datos, para no parpadear vacío.)
  // La pantalla de contraseña nueva también necesita quitar el splash.
  useEffect(() => {
    if (status === 'unauthenticated' || passwordRecovery) hideAppSplash();
  }, [status, passwordRecovery]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        {passwordRecovery ? (
          <ResetPasswordView />
        ) : status === 'authenticated' ? (
          featureFlags.billingEnabled ? (
            <BillingGate userId={userId}>
              <AuthenticatedApp key={userId ?? 'mono'} />
            </BillingGate>
          ) : (
            <AuthenticatedApp key={userId ?? 'mono'} />
          )
        ) : status === 'unauthenticated' ? (
          <LoginView />
        ) : null}
        <ToastStack />
        <ConfirmSheet />
        <EnvBadge />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
