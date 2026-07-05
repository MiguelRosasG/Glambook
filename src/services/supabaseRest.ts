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

/**
 * Error de la API de Supabase con su código Postgres/PostgREST. La cola offline
 * lo usa para distinguir fallos transitorios (red, servidor caído: reintentar)
 * de rechazos permanentes (CHECK/FK/RLS: reintentar es inútil, se descarta).
 */
export class SupabaseRestError extends Error {
  readonly code: string | null;
  constructor(message: string, code: string | null) {
    super(message);
    this.name = 'SupabaseRestError';
    this.code = code;
  }
}

/**
 * True si el error es un rechazo PERMANENTE del motor: la misma operación
 * fallará siempre, no tiene sentido dejarla en la cola.
 * - 22xxx: datos inválidos (formato).
 * - 23xxx: integridad (FK, unique, CHECK) — incluye los CHECK de 004_hardening.
 * - 42501: RLS (intento de tocar una fila de otro usuario).
 * OJO: 42P01 (tabla inexistente) NO es permanente aquí a propósito: la cola
 * cuenta con reintentar cuando la tabla se cree (caso `blocks`).
 */
export function isPermanentDbError(e: unknown): boolean {
  const code = e instanceof SupabaseRestError ? e.code : null;
  if (!code) return false;
  return code === '42501' || /^2[23]/.test(code);
}

/** Trae todas las filas de una tabla. */
export async function sbSelectAll<T>(table: SyncTable): Promise<T[]> {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw new SupabaseRestError(`[${table}] select error: ${error.message}`, error.code ?? null);
  return (data ?? []) as T[];
}

/** Inserta o actualiza (por id) una fila en una tabla. */
export async function sbUpsert<T extends object>(table: SyncTable, row: T): Promise<void> {
  const { error } = await supabase.from(table).upsert(row as Record<string, unknown>);
  if (error) throw new SupabaseRestError(`[${table}] upsert error: ${error.message}`, error.code ?? null);
}

/** Elimina una fila por id. */
export async function sbDelete(table: SyncTable, id: string): Promise<void> {
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw new SupabaseRestError(`[${table}] delete error: ${error.message}`, error.code ?? null);
}
