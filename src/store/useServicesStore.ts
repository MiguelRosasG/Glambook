import { create } from 'zustand';
import type { Service, NewServiceInput, UpdateServiceInput } from '@/types';
import { buildNewService, applyServiceUpdate, pushService, deleteServiceRemote } from '@/services/servicesService';
import { persistDB } from './persistDB';

interface ServicesState {
  services: Service[];
  setServices: (services: Service[]) => void;
  getService: (id: string) => Service | undefined;
  addService: (input: NewServiceInput) => Service;
  updateService: (update: UpdateServiceInput) => void;
  removeService: (id: string) => void;
  /**
   * Servicios marcados como activos, para mostrar al crear una cita.
   * ⚠️ NUNCA llamar dentro de un selector useServicesStore((s) => s.activeServices()):
   * crea un array nuevo cada vez y provoca un bucle infinito de renders.
   * Lee `services` con el selector y filtra con .filter(s => s.active) en el componente.
   */
  activeServices: () => Service[];
}

export const useServicesStore = create<ServicesState>((set, get) => ({
  services: [],

  setServices: (services) => {
    set({ services });
    persistDB({ services });
  },

  getService: (id) => get().services.find((s) => s.id === id),

  activeServices: () => get().services.filter((s) => s.active),

  addService: (input) => {
    const service = buildNewService(input);
    const services = [...get().services, service];
    set({ services });
    persistDB({ services });
    void pushService(service);
    return service;
  },

  updateService: (update) => {
    const existing = get().getService(update.id);
    if (!existing) {
      console.warn('[useServicesStore] updateService: servicio no encontrado', update.id);
      return;
    }
    const updated = applyServiceUpdate(existing, update);
    const services = get().services.map((s) => (s.id === updated.id ? updated : s));
    set({ services });
    persistDB({ services });
    void pushService(updated);
  },

  removeService: (id) => {
    const services = get().services.filter((s) => s.id !== id);
    set({ services });
    persistDB({ services });
    void deleteServiceRemote(id);
  },
}));
