import { supabase } from '@/config/supabaseClient';
import type { SyncTable } from '@/types';

/**
 * Helpers genéricos sobre supabase-js para hacer upsert/select/delete
 * sin repetir código en cada servicio de entidad concreta.
 *
 * Importante: ESTE ES EL ÚNICO ARCHIVO (junto a supabaseClient.ts) que debería
 * importar el cliente de Supabase directamente. Los servicios de entidad
 * (clientsService, appointmentsService...) usan estas funciones, y los
 * componentes/hooks nunca llaman a Supabase directamente.
 */

/** Trae todas las filas de una tabla. */
export async function sbSelectAll<T>(table: SyncTable): Promise<T[]> {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw new Error(`[${table}] select error: ${error.message}`);
  return (data ?? []) as T[];
}

/** Inserta o actualiza (por id) una fila en una tabla. */
export async function sbUpsert<T extends object>(table: SyncTable, row: T): Promise<void> {
  const { error } = await supabase.from(table).upsert(row as Record<string, unknown>);
  if (error) throw new Error(`[${table}] upsert error: ${error.message}`);
}

/** Elimina una fila por id. */
export async function sbDelete(table: SyncTable, id: string): Promise<void> {
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw new Error(`[${table}] delete error: ${error.message}`);
}
