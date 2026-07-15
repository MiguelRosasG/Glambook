import { lazy, Suspense } from 'react';
import { Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { useClientsStore } from '@/store/useClientsStore';

/**
 * Rutas de la app con code-splitting (React.lazy + Suspense), tal como
 * especifica migracion.md punto 2.D para reducir el consumo de memoria
 * en el APK. Cada feature exporta su View principal desde su carpeta views/.
 */
const DashboardView = lazy(() => import('@/features/dashboard/views/DashboardView'));
const AgendaView = lazy(() => import('@/features/agenda/views/AgendaView'));
const ClientsView = lazy(() => import('@/features/clients/views/ClientsView'));
const ClientDetailView = lazy(() => import('@/features/clients/views/ClientDetailView'));
const StatsView = lazy(() => import('@/features/stats/views/StatsView'));
const OpportunitiesView = lazy(() => import('@/features/opportunities/views/OpportunitiesView'));
const BusinessView = lazy(() => import('@/features/business/views/BusinessView'));
const SettingsView = lazy(() => import('@/features/settings/views/SettingsView'));

function RouteFallback() {
  return <div className="flex h-full items-center justify-center text-text-3 text-sm">Cargando...</div>;
}

/**
 * Envoltorio de la ficha de cliente: necesita useNavigate/useParams para
 * construir el botón "volver" del Header con el nombre real de la clienta,
 * algo que AppRouter no puede hacer directamente sin perder el lazy loading.
 */
function ClientDetailRoute() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const client = useClientsStore((s) => (id ? s.getClient(id) : undefined));

  return (
    <AppShell title={client?.name ?? 'Cliente'} onBack={() => navigate('/clientes')}>
      <ClientDetailView />
    </AppShell>
  );
}

/**
 * Ajustes ya no es una pestaña de la barra inferior: se llega desde el
 * engranaje de la cabecera, así que se muestra con botón de volver.
 */
function SettingsRoute() {
  const navigate = useNavigate();
  return (
    <AppShell title="Ajustes" onBack={() => navigate(-1)}>
      <SettingsView />
    </AppShell>
  );
}

/**
 * Oportunidades es a la vez pestaña del menú lateral (escritorio) y pantalla a
 * la que se entra desde el Inicio (móvil). En móvil lleva flecha de volver; el
 * título va en la cabecera (la vista solo pinta su PageHeader en escritorio).
 */
function OpportunitiesRoute() {
  const navigate = useNavigate();
  return (
    <AppShell title="Oportunidades" onBack={() => navigate('/')} desktopWidth="md">
      <OpportunitiesView />
    </AppShell>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route
          path="/"
          element={
            <AppShell showFab desktopWidth="xl">
              <DashboardView />
            </AppShell>
          }
        />
        <Route
          path="/agenda"
          element={
            <AppShell showFab desktopWidth="full">
              <AgendaView />
            </AppShell>
          }
        />
        <Route
          path="/clientes"
          element={
            <AppShell desktopWidth="xl">
              <ClientsView />
            </AppShell>
          }
        />
        <Route path="/clientes/:id" element={<ClientDetailRoute />} />
        <Route
          path="/negocio"
          element={
            <AppShell desktopWidth="md">
              <BusinessView />
            </AppShell>
          }
        />
        <Route
          path="/estadisticas"
          element={
            <AppShell desktopWidth="xl">
              <StatsView />
            </AppShell>
          }
        />
        <Route path="/oportunidades" element={<OpportunitiesRoute />} />
        <Route path="/ajustes" element={<SettingsRoute />} />
      </Routes>
    </Suspense>
  );
}
