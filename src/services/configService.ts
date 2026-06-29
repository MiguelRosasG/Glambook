import type { BusinessConfig, ConfigRow } from '@/types';
import { DEFAULT_CONFIG } from '@/types';
import { supabase } from '@/config/supabaseClient';
import { featureFlags } from '@/config/featureFlags';
import { enqueueOperation } from './syncQueueService';

/**
 * Servicio de Configuración del negocio (una columna jsonb `data`).
 *
 * - Mono-negocio (sin login): fila única `id=1`.
 * - Multi-negocio (flag authEnabled): una fila por usuario. El PK es `user_id`
 *   y la BBDD lo rellena con `auth.uid()`, así que la app NO manda `id`; el
 *   upsert resuelve conflictos por `user_id` y RLS limita la lectura a la fila
 *   del propio usuario (por eso no hace falta filtrar por id en el select).
 */
const authEnabled = featureFlags.authEnabled;

export async function fetchConfig(): Promise<BusinessConfig> {
  const base = supabase.from('config').select('*');
  const { data, error } = await (authEnabled ? base.maybeSingle() : base.eq('id', 1).maybeSingle());
  if (error) throw new Error(`[config] select error: ${error.message}`);
  const row = data as ConfigRow | null;
  return row ? { ...DEFAULT_CONFIG, ...row.data } : DEFAULT_CONFIG;
}

export async function pushConfig(config: BusinessConfig): Promise<void> {
  // Con login omitimos `id` (lo gobierna user_id); sin login mantenemos id=1.
  const row = authEnabled ? { data: config } : { id: 1, data: config };
  if (!navigator.onLine) {
    enqueueOperation({ type: 'upsert', table: 'config', row });
    return;
  }
  try {
    const { error } = authEnabled
      ? await supabase.from('config').upsert({ data: config }, { onConflict: 'user_id' })
      : await supabase.from('config').upsert({ id: 1, data: config });
    if (error) throw new Error(error.message);
  } catch (e) {
    enqueueOperation({ type: 'upsert', table: 'config', row });
    throw e;
  }
}
