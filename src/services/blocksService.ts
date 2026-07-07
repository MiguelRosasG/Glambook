import type { TimeBlock, BlockRow } from '@/types';
import { sbUpsert, sbDelete, sbSelectAll } from './supabaseRest';
import { enqueueOperation } from './syncQueueService';

/**
 * Servicio de Bloqueos de tiempo. Mismo patrón que el resto de entidades, pero
 * sin dependencias (no hay FK contra otras tablas). La tabla `blocks` puede no
 * existir todavía si la usuaria aún no ha corrido el SQL de creación; por eso
 * performFullSync aísla el fetch para que un fallo aquí no rompa el resto.
 */

function rowToBlock(row: BlockRow): TimeBlock {
  return {
    id: row.id,
    date: row.date,
    start: row.start_time,
    end: row.end_time,
    reason: row.reason || '',
    recurrence: row.recurrence ?? null,
    employeeId: row.employee_id ?? null,
    createdAt: row.created_at || Date.now(),
  };
}

function blockToRow(b: TimeBlock): BlockRow {
  return {
    id: b.id,
    date: b.date,
    start_time: b.start,
    end_time: b.end,
    reason: b.reason || '',
    recurrence: b.recurrence ?? null,
    employee_id: b.employeeId ?? null,
    created_at: b.createdAt,
  };
}

export async function fetchBlocks(): Promise<TimeBlock[]> {
  const rows = await sbSelectAll<BlockRow>('blocks');
  return rows.map(rowToBlock);
}

export async function pushBlock(block: TimeBlock): Promise<void> {
  const row = blockToRow(block);
  if (!navigator.onLine) {
    enqueueOperation({ type: 'upsert', table: 'blocks', row });
    return;
  }
  try {
    await sbUpsert('blocks', row);
  } catch (e) {
    enqueueOperation({ type: 'upsert', table: 'blocks', row });
    throw e;
  }
}

export async function deleteBlockRemote(id: string): Promise<void> {
  if (!navigator.onLine) {
    enqueueOperation({ type: 'delete', table: 'blocks', id });
    return;
  }
  try {
    await sbDelete('blocks', id);
  } catch (e) {
    enqueueOperation({ type: 'delete', table: 'blocks', id });
    throw e;
  }
}
