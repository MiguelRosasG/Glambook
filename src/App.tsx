import { useEffect, useRef, useState, type ReactNode } from 'react';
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
import BookingView from '@/features/booking/views/BookingView';
import BookingManageView from '@/features/booking/views/BookingManageView';
import OnboardingWizard from '@/features/onboarding/OnboardingWizard';
import PaywallView from '@/features/billing/views/PaywallView';
import { WelcomeTrialModal } from '@/features/billing/components/WelcomeTrialModal';
import { useSyncQueue, useNotificationScheduler, useRealtimeSync } from '@/hooks';
import { featureFlags } from '@/config/featureFlags';
import { useUIStore } from '@/store/useUIStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useSyncStore } from '@/store/useSyncStore';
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
  // Onboarding de primer uso: mostrar solo si tras el PRIMER intento de sync la
  // cuenta sigue sin servicios. Decidirlo con los datos locales del primer
  // frame (como antes) enseñaba el asistente a cuentas veteranas en cualquier
  // navegador/dispositivo recién estrenado: la nube aún no había bajado y lo
  // local estaba vacío. Ahora se espera al sync; si trae servicios, se marca
  // como hecho y no vuelve a evaluarse en este dispositivo.
  const [showOnboarding, setShowOnboarding] = useState(false);
  const onboardingDecided = useRef(false);
  const syncStatus = useSyncStore((s) => s.status);
  const servicesCount = useServicesStore((s) => s.services.length);

  useEffect(() => {
    if (onboardingDecided.current) return;
    try {
      if (localStorage.getItem(dataKeys.onboardingDone()) === '1') {
        onboardingDecided.current = true;
        return;
      }
      if (servicesCount > 0) {
        onboardingDecided.current = true;
        localStorage.setItem(dataKeys.onboardingDone(), '1');
        return;
      }
    } catch {
      onboardingDecided.current = true; // ante la duda, no interrumpir.
      return;
    }
    if (syncStatus === 'idle' || syncStatus === 'syncing') return; // esperar al primer sync
    onboardingDecided.current = true;
    setShowOnboarding(true);
  }, [syncStatus, servicesCount]);

  // Salvaguarda: si el primer sync nunca llega a arrancar (p. ej. un estado
  // raro de red), a los 8s se decide con lo local para no esconder el
  // asistente a una cuenta genuinamente nueva.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onboardingDecided.current) return;
      try {
        if (localStorage.getItem(dataKeys.onboardingDone()) === '1') return;
      } catch {
        return;
      }
      if (useServicesStore.getState().services.length > 0) return;
      onboardingDecided.current = true;
      setShowOnboarding(true);
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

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
  useRealtimeSync();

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
  const accent = useUIStore((s) => s.accent);

  // Escucha de sesión: una sola vez. init() devuelve su propia limpieza.
  useEffect(() => useAuthStore.getState().init(), []);

  // Aplica la clase .dark al <html> según el tema guardado/sistema.
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  // Aplica la paleta de acento elegida (color principal) al <html>.
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  // Página PÚBLICA de reserva (/reserva/<slug>): sin login, sin stores del
  // negocio. Se decide por el pathname en el arranque; una clienta nunca
  // navega de ahí al resto de la app (y viceversa se llega recargando).
  const isPublicBooking = window.location.pathname.startsWith('/reserva/');
  // Página PÚBLICA de gestión de cita (/cita/<token>): sin login, el cliente
  // cancela/reagenda su cita con el token de su enlace.
  const isPublicManage = window.location.pathname.startsWith('/cita/');

  // Sin sesión: ocultar el splash para que se vea el login. (Con sesión lo
  // oculta AuthenticatedApp tras cargar los datos, para no parpadear vacío.)
  // La pantalla de contraseña nueva y la página pública también lo necesitan.
  useEffect(() => {
    if (status === 'unauthenticated' || passwordRecovery || isPublicBooking || isPublicManage) hideAppSplash();
  }, [status, passwordRecovery, isPublicBooking, isPublicManage]);

  if (isPublicBooking) {
    return (
      <ErrorBoundary>
        <BookingView />
        <ToastStack />
      </ErrorBoundary>
    );
  }

  if (isPublicManage) {
    return (
      <ErrorBoundary>
        <BookingManageView />
        <ToastStack />
        <ConfirmSheet />
      </ErrorBoundary>
    );
  }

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
