import type { Service, ServiceRow, NewServiceInput, UpdateServiceInput } from '@/types';
import { sbUpsert, sbDelete, sbSelectAll } from './supabaseRest';
import { enqueueOperation } from './syncQueueService';

/**
 * Servicio de Servicios (catálogo de tratamientos: "Manicura francesa", etc).
 * Mismo patrón que clientsService.ts — ver comentario allí.
 */

function rowToService(row: ServiceRow): Service {
  return {
    id: row.id,
    name: row.name,
    duration: row.duration || 60,
    price: row.price || 0,
    color: row.color || '#c9687a',
    active: row.active !== false,
  };
}

function serviceToRow(service: Service): ServiceRow {
  return {
    id: service.id,
    name: service.name,
    duration: service.duration || 60,
    price: service.price || 0,
    color: service.color || '#c9687a',
    active: service.active !== false,
  };
}

export async function fetchServices(): Promise<Service[]> {
  const rows = await sbSelectAll<ServiceRow>('services');
  return rows.map(rowToService);
}

export async function pushService(service: Service): Promise<void> {
  const row = serviceToRow(service);
  if (!navigator.onLine) {
    enqueueOperation({ type: 'upsert', table: 'services', row });
    return;
  }
  try {
    await sbUpsert('services', row);
  } catch (e) {
    enqueueOperation({ type: 'upsert', table: 'services', row });
    throw e;
  }
}

export async function deleteServiceRemote(id: string): Promise<void> {
  if (!navigator.onLine) {
    enqueueOperation({ type: 'delete', table: 'services', id });
    return;
  }
  try {
    await sbDelete('services', id);
  } catch (e) {
    enqueueOperation({ type: 'delete', table: 'services', id });
    throw e;
  }
}

export function buildNewService(input: NewServiceInput): Service {
  return { ...input, id: crypto.randomUUID() };
}

export function applyServiceUpdate(existing: Service, update: UpdateServiceInput): Service {
  return { ...existing, ...update };
}
