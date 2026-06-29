import { useEffect } from 'react';
import { useOnlineStatus } from './useOnlineStatus';
import { useSyncStore } from '@/store/useSyncStore';

/**
 * Hook que dispara una sincronización completa automáticamente cuando:
 * - la app arranca (montaje inicial)
 * - el dispositivo recupera la conexión tras estar offline
 *
 * Equivalente directo al listener `window.addEventListener('online', ...)`
 * + la IIFE de arranque que había en el index.html original.
 * Se monta una sola vez en App.tsx.
 */
export function useSyncQueue(): void {
  const isOnline = useOnlineStatus();
  const runFullSync = useSyncStore((s) => s.runFullSync);

  // Sync inicial al montar la app
  useEffect(() => {
    void runFullSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync al recuperar conexión (con un pequeño delay para que la red se estabilice)
  useEffect(() => {
    if (!isOnline) return;
    const timeout = setTimeout(() => void runFullSync(), 1000);
    return () => clearTimeout(timeout);
  }, [isOnline, runFullSync]);
}
