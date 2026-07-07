/**
 * Tipos relacionados con la cola de sincronización offline.
 * Ver services/syncQueueService.ts para la lógica.
 */

export type SyncTable = 'clients' | 'services' | 'employees' | 'appointments' | 'blocks' | 'config';
export type SyncOperationType = 'upsert' | 'delete';

export interface SyncOperation {
  type: SyncOperationType;
  table: SyncTable;
  /** Presente cuando type === 'upsert'. Se castea a Record<string, unknown> internamente. */
  row?: object;
  /** Presente cuando type === 'delete' */
  id?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'offline';
