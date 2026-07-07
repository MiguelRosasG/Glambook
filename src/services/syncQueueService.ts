import { dataKeys } from '@/config/storageKeys';
import type { SyncOperation } from '@/types';
import { sbUpsert, sbDelete, isPermanentDbError } from './supabaseRest';

/**
 * Cola de sincronización offline.
 *
 * Si una operación contra Supabase falla (sin conexión, o error de red),
 * se guarda aquí en lugar de perderse. En cuanto se recupera la conexión
 * (ver hooks/useOnlineStatus.ts y store/useSyncStore.ts), se vacía la cola
 * reintentando cada operación en orden.
 *
 * Equivalente directo a la solución que ya funciona en la PWA actual
 * (queueAdd/queueFlush en index.html), migrado a TypeScript.
 */

/**
 * Columnas NOT NULL por tabla. Un upsert encolado que las tenga vacías es una
 * operación corrupta (p.ej. de un bug previo) y se descarta en vez de
 * reintentarla en bucle contra Supabase (que la rechazará siempre con 400).
 */
const REQUIRED_COLUMNS: Record<string, string[]> = {
  appointments: ['id', 'client_id', 'date', 'time'],
  blocks: ['id', 'date', 'start_time', 'end_time'],
  employees: ['id', 'name'],
};

/**
 * Orden de dependencia para vaciar la cola sin violar foreign keys.
 *
 * appointments.client_id -> clients.id (FK appointments_client_id_fkey),
 * por lo que:
 *  - en UPSERT, los clientes deben subir ANTES que las citas (padres primero).
 *  - en DELETE, las citas deben borrarse ANTES que los clientes (hijos primero).
 * Sin esto, una cola con [upsert cita, upsert cliente] fallaría siempre con
 * 409 / foreign key violation aunque el cliente sí esté en la cola.
 */
// blocks y employees no tienen FK, así que su prioridad es neutra (0) en ambos sentidos.
const UPSERT_PRIORITY: Record<string, number> = { clients: 0, services: 0, employees: 0, config: 0, blocks: 0, appointments: 1 };
const DELETE_PRIORITY: Record<string, number> = { appointments: 0, blocks: 0, employees: 0, clients: 1, services: 1, config: 1 };

function operationPriority(op: SyncOperation): number {
  return op.type === 'delete' ? (DELETE_PRIORITY[op.table] ?? 0) : (UPSERT_PRIORITY[op.table] ?? 0);
}

function isUpsertRowValid(table: string, row: Record<string, unknown>): boolean {
  const required = REQUIRED_COLUMNS[table];
  if (!required) return true;
  return required.every((col) => {
    const value = row[col];
    return value !== null && value !== undefined && value !== '';
  });
}

function loadQueue(): SyncOperation[] {
  try {
    const raw = localStorage.getItem(dataKeys.syncQueue());
    return raw ? (JSON.parse(raw) as SyncOperation[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: SyncOperation[]): void {
  try {
    localStorage.setItem(dataKeys.syncQueue(), JSON.stringify(queue));
  } catch (e) {
    console.warn('[syncQueueService] Error guardando cola:', e);
  }
}

/**
 * Añade una operación a la cola. Si ya existe una operación pendiente para
 * la misma tabla+id, la sustituye (evita reintentar versiones antiguas).
 */
export function enqueueOperation(op: SyncOperation): void {
  const queue = loadQueue();
  const opId = (op.row as { id?: string } | undefined)?.id ?? op.id;
  const idx = queue.findIndex((q) => {
    const qId = (q.row as { id?: string } | undefined)?.id ?? q.id;
    return q.type === op.type && q.table === op.table && qId === opId;
  });
  if (idx >= 0) queue[idx] = op;
  else queue.push(op);
  saveQueue(queue);
}

/** Número de operaciones pendientes en la cola (útil para mostrar un badge). */
export function pendingOperationsCount(): number {
  return loadQueue().length;
}

/**
 * Intenta vaciar la cola contra Supabase. Las operaciones que fallen se
 * mantienen en la cola para el siguiente intento. No lanza excepción:
 * el resultado indica cuántas operaciones quedaron pendientes.
 */
export async function flushQueue(): Promise<{ flushed: number; remaining: number }> {
  const queue = loadQueue();
  if (queue.length === 0) return { flushed: 0, remaining: 0 };
  if (!navigator.onLine) return { flushed: 0, remaining: queue.length };

  const failed: SyncOperation[] = [];

  // Procesar en orden de dependencia (padres antes que hijos en upsert, al
  // revés en delete) sin perder el orden relativo dentro de cada grupo.
  const ordered = [...queue].sort((a, b) => operationPriority(a) - operationPriority(b));

  for (const op of ordered) {
    try {
      if (op.type === 'upsert' && op.row) {
        // Descartar (no reintentar) operaciones corruptas con campos NOT NULL vacíos.
        if (!isUpsertRowValid(op.table, op.row as Record<string, unknown>)) {
          console.warn('[syncQueueService] Operación corrupta descartada (campos obligatorios vacíos):', op);
          continue;
        }
        await sbUpsert(op.table, op.row as Record<string, unknown>);
      } else if (op.type === 'delete' && op.id) {
        await sbDelete(op.table, op.id);
      }
    } catch (e) {
      // Rechazo permanente del motor (CHECK/FK/RLS): reintentarlo es inútil y
      // dejaría la cola atascada en rojo para siempre. Se descarta; el estado
      // bueno sigue en la nube y vuelve en el próximo sync completo.
      if (isPermanentDbError(e)) {
        console.warn('[syncQueueService] Operación rechazada por el servidor (permanente), descartada:', op, e);
        continue;
      }
      console.warn('[syncQueueService] Operación fallida, se mantiene en cola:', op, e);
      failed.push(op);
    }
  }

  saveQueue(failed);
  return { flushed: queue.length - failed.length, remaining: failed.length };
}
