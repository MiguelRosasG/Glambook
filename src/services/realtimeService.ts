import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/config/supabaseClient';

/** Tablas de datos del negocio cuyos cambios remotos deben reflejarse en vivo. */
const TABLES = ['appointments', 'blocks', 'clients', 'services', 'employees', 'config'] as const;

/**
 * Suscripción en tiempo real a los cambios del usuario (Supabase Realtime).
 * No aplica los cambios por su cuenta: avisa (`onRemoteChange`) y el caller
 * dispara la sincronización completa de siempre — un solo camino de datos,
 * el realtime es solo el "empujón".
 *
 * Requiere la migración 007 (publicación supabase_realtime + REPLICA IDENTITY
 * FULL en las tablas); sin ella simplemente no llegan eventos, sin error.
 *
 * También avisa al RE-suscribirse tras una reconexión (websocket caído,
 * ordenador dormido...), para recuperar lo que haya pasado mientras tanto.
 *
 * Devuelve la función de limpieza (cerrar el canal).
 */
export function subscribeToDataChanges(userId: string, onRemoteChange: () => void): () => void {
  let channel: RealtimeChannel = supabase.channel(`db-changes-${userId}`);
  for (const table of TABLES) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` },
      onRemoteChange,
    );
  }

  // El primer SUBSCRIBED es el arranque normal (useSyncQueue ya sincroniza al
  // montar); solo los siguientes son reconexiones que requieren ponerse al día.
  let firstSubscribe = true;
  channel.subscribe((status) => {
    if (status !== 'SUBSCRIBED') return;
    if (firstSubscribe) {
      firstSubscribe = false;
      return;
    }
    onRemoteChange();
  });

  return () => {
    void supabase.removeChannel(channel);
  };
}
