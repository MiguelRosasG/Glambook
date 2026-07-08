import { useEffect } from 'react';
import { featureFlags } from '@/config/featureFlags';
import { useAuthStore } from '@/store/useAuthStore';
import { useSyncStore } from '@/store/useSyncStore';
import { subscribeToDataChanges } from '@/services/realtimeService';

/**
 * Tiempo real entre dispositivos: mientras la app está abierta (web o APK),
 * un cambio hecho en otro dispositivo dispara aquí la sincronización de
 * siempre y la UI se actualiza sola.
 *
 * Debounce de 800ms: una ráfaga de eventos (p. ej. "cancelar día" marca N
 * citas) provoca UNA sync, no N. Los eventos eco de los propios cambios
 * locales también caen aquí; la sync completa es idempotente y barata a esta
 * escala, no compensa distinguirlos.
 *
 * Solo con login (multi-negocio): en modo mono-negocio no hay user_id por el
 * que filtrar y el caso de uso (varios dispositivos a la vez) es del multi.
 */
export function useRealtimeSync(): void {
  const userId = useAuthStore((s) => s.user?.id ?? null);

  useEffect(() => {
    if (!featureFlags.authEnabled || !userId) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribeToDataChanges(userId, () => {
      clearTimeout(timer);
      timer = setTimeout(() => void useSyncStore.getState().runFullSync(), 800);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
}
