import type { Client, ClientRow, NewClientInput, UpdateClientInput } from '@/types';
import { sbUpsert, sbDelete, sbSelectAll } from './supabaseRest';
import { enqueueOperation } from './syncQueueService';

/**
 * Servicio de Clientes. Esta es la ÚNICA capa que sabe cómo se guardan
 * los clientes (Supabase + cola offline). Los componentes y el store
 * (useClientsStore) nunca hablan con Supabase directamente: siempre pasan
 * por aquí. Si el día de mañana se sustituye Supabase por un backend propio,
 * solo se reescribe este archivo.
 */

function rowToClient(row: ClientRow): Client {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone ?? '',
    email: row.email ?? '',
    notes: row.notes ?? '',
    color: row.color || '#c9687a',
    availability: row.availability || 'any',
    repeatInterval: row.repeat_interval ?? null,
    birthday: row.birthday ?? null,
    tags: row.tags ?? [],
    createdAt: row.created_at ?? Date.now(),
  };
}

function clientToRow(client: Client): ClientRow {
  return {
    id: client.id,
    name: client.name,
    phone: client.phone || null,
    email: client.email || null,
    notes: client.notes || null,
    color: client.color || '#c9687a',
    availability: client.availability || 'any',
    repeat_interval: client.repeatInterval ?? null,
    birthday: client.birthday ?? null,
    tags: client.tags ?? [],
    created_at: client.createdAt,
  };
}

/** Trae todos los clientes desde Supabase (usado al sincronizar al arrancar la app). */
export async function fetchClients(): Promise<Client[]> {
  const rows = await sbSelectAll<ClientRow>('clients');
  return rows.map(rowToClient);
}

/**
 * Sube (crea o actualiza) un cliente a Supabase. Si no hay conexión o falla
 * la petición, la operación se encola para reintentar más tarde — nunca
 * se pierde el dato.
 */
export async function pushClient(client: Client): Promise<void> {
  const row = clientToRow(client);
  if (!navigator.onLine) {
    enqueueOperation({ type: 'upsert', table: 'clients', row });
    return;
  }
  try {
    await sbUpsert('clients', row);
  } catch (e) {
    enqueueOperation({ type: 'upsert', table: 'clients', row });
    throw e;
  }
}

/** Elimina un cliente remotamente, encolando si falla. */
export async function deleteClientRemote(id: string): Promise<void> {
  if (!navigator.onLine) {
    enqueueOperation({ type: 'delete', table: 'clients', id });
    return;
  }
  try {
    await sbDelete('clients', id);
  } catch (e) {
    enqueueOperation({ type: 'delete', table: 'clients', id });
    throw e;
  }
}

/** Crea el objeto Client completo (con id y createdAt) a partir de los datos del formulario. */
export function buildNewClient(input: NewClientInput): Client {
  return {
    ...input,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };
}

/** Aplica una actualización parcial sobre un cliente existente. */
export function applyClientUpdate(existing: Client, update: UpdateClientInput): Client {
  return { ...existing, ...update };
}
