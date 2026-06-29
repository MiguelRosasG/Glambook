import { create } from 'zustand';
import type { Client, NewClientInput, UpdateClientInput } from '@/types';
import { buildNewClient, applyClientUpdate, pushClient, deleteClientRemote } from '@/services/clientsService';
import { persistDB } from './persistDB';
import { useAppointmentsStore } from './useAppointmentsStore';

interface ClientsState {
  clients: Client[];
  setClients: (clients: Client[]) => void;
  getClient: (id: string) => Client | undefined;
  addClient: (input: NewClientInput) => Client;
  updateClient: (update: UpdateClientInput) => void;
  removeClient: (id: string) => void;
}

/**
 * Store de Clientes. Cada mutación sigue el mismo patrón "offline-first":
 * 1. Actualiza el estado en memoria (UI instantánea)
 * 2. Persiste en localStorage (persistDB) — sobrevive a recargas
 * 3. Sube a Supabase en background (pushClient) — si falla, queda en cola
 *
 * Ningún componente debe llamar a clientsService directamente: siempre
 * a través de este store, para que el estado de React y localStorage
 * nunca se desincronicen entre sí.
 */
export const useClientsStore = create<ClientsState>((set, get) => ({
  clients: [],

  setClients: (clients) => {
    set({ clients });
    persistDB({ clients });
  },

  getClient: (id) => get().clients.find((c) => c.id === id),

  addClient: (input) => {
    const client = buildNewClient(input);
    const clients = [...get().clients, client];
    set({ clients });
    persistDB({ clients });
    void pushClient(client);
    return client;
  },

  updateClient: (update) => {
    const existing = get().getClient(update.id);
    if (!existing) {
      console.warn('[useClientsStore] updateClient: cliente no encontrado', update.id);
      return;
    }
    const updated = applyClientUpdate(existing, update);
    const clients = get().clients.map((c) => (c.id === updated.id ? updated : c));
    set({ clients });
    persistDB({ clients });
    void pushClient(updated);
  },

  /**
   * Elimina un cliente y, en cascada, todas sus citas — igual que hacía
   * Data.deleteClient() en la PWA original y que ON DELETE CASCADE ya hace
   * en la tabla appointments de Supabase. Se borran aquí también en local
   * para que la UI sea coherente al instante, sin esperar al siguiente sync.
   */
  removeClient: (id) => {
    const clients = get().clients.filter((c) => c.id !== id);
    set({ clients });
    persistDB({ clients });
    void deleteClientRemote(id);

    const appointmentsStore = useAppointmentsStore.getState();
    const clientAppointmentIds = appointmentsStore.appointments.filter((a) => a.clientId === id).map((a) => a.id);
    clientAppointmentIds.forEach((appointmentId) => appointmentsStore.removeAppointment(appointmentId));
  },
}));
