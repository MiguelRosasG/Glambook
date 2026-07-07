import { create } from 'zustand';
import type { SyncStatus } from '@/types';
import { featureFlags } from '@/config/featureFlags';
import { performFullSync } from '@/services/syncService';
import { pendingOperationsCount } from '@/services/syncQueueService';
import { pushBlock } from '@/services/blocksService';
import { pushEmployee } from '@/services/employeesService';
import { snapshotLocalDB } from '@/services/localStorageService';
import { useClientsStore } from './useClientsStore';
import { useServicesStore } from './useServicesStore';
import { useEmployeesStore } from './useEmployeesStore';
import { useAppointmentsStore } from './useAppointmentsStore';
import { useBlocksStore } from './useBlocksStore';
import { useConfigStore } from './useConfigStore';
import { useAuthStore } from './useAuthStore';

interface SyncState {
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: number | null;
  /** Vacía la cola offline y trae datos frescos de Supabase, repartiéndolos a cada store de entidad. */
  runFullSync: () => Promise<void>;
  setStatus: (status: SyncStatus) => void;
  refreshPendingCount: () => void;
}

/**
 * Store de estado de sincronización. No guarda los datos de negocio
 * (eso vive en useClientsStore, useAppointmentsStore, etc), solo el
 * estado del proceso de sync: si está sincronizando, si hay errores,
 * cuántas operaciones quedan pendientes en la cola offline.
 */
export const useSyncStore = create<SyncState>((set, get) => ({
  status: 'idle',
  pendingCount: 0,
  lastSyncedAt: null,

  setStatus: (status) => set({ status }),

  refreshPendingCount: () => set({ pendingCount: pendingOperationsCount() }),

  runFullSync: async () => {
    // En multi-negocio no sincronizamos sin sesión: sin JWT, RLS no devolvería
    // nada y no debemos tocar la nube hasta tener usuario. (El gate de App.tsx ya
    // lo evita; esto protege además la carrera al cerrar sesión.)
    if (featureFlags.authEnabled && !useAuthStore.getState().session) {
      return;
    }

    if (!navigator.onLine) {
      set({ status: 'offline' });
      get().refreshPendingCount();
      return;
    }

    set({ status: 'syncing' });
    try {
      const result = await performFullSync();
      if (result.clients) useClientsStore.getState().setClients(result.clients);
      if (result.services) useServicesStore.getState().setServices(result.services);
      if (result.appointments) useAppointmentsStore.getState().setAppointments(result.appointments);
      if (result.config) useConfigStore.getState().setConfig(result.config);

      // Bloqueos: solo si el fetch trajo algo (undefined = la tabla no existe aún,
      // no tocamos lo local). Reconciliamos en vez de reemplazar: los bloqueos
      // locales que aún no están en la nube se suben y se conservan, para no
      // perder los creados antes de existir la tabla.
      if (result.blocks) {
        const remote = result.blocks;
        const remoteIds = new Set(remote.map((b) => b.id));
        const localOnly = useBlocksStore.getState().blocks.filter((b) => !remoteIds.has(b.id));
        localOnly.forEach((b) => void pushBlock(b));
        useBlocksStore.getState().setBlocks([...remote, ...localOnly]);
      }

      // Equipo: mismo trato tolerante que los bloqueos (tabla de la migración 006).
      if (result.employees) {
        const remote = result.employees;
        const remoteIds = new Set(remote.map((e) => e.id));
        const localOnly = useEmployeesStore.getState().employees.filter((e) => !remoteIds.has(e.id));
        localOnly.forEach((e) => void pushEmployee(e));
        useEmployeesStore.getState().setEmployees([...remote, ...localOnly]);
      }

      // Tras un sync correcto, refrescar la copia "último estado bueno".
      snapshotLocalDB();
      set({ status: 'ok', lastSyncedAt: Date.now() });
    } catch (e) {
      console.warn('[useSyncStore] Error en sincronización completa:', e);
      set({ status: 'error' });
    } finally {
      get().refreshPendingCount();
    }
  },
}));
