import { useEffect, useState } from 'react';

/**
 * Hook que expone si el dispositivo tiene conexión, reactivo a los eventos
 * 'online'/'offline' del navegador. Usado por componentes que quieren
 * mostrar un indicador visual (ver components/layout/SyncBadge.tsx).
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
