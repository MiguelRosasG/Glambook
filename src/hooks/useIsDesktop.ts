import { useSyncExternalStore } from 'react';

/**
 * Mismo corte que el breakpoint `lg` de Tailwind (1024px), que es el único
 * interruptor móvil/escritorio de toda la app. Se usa cuando el cambio de
 * presentación no puede ser solo CSS (montar la agenda de columnas en vez del
 * timeline móvil, sin tener ambos en el DOM con sus drawers duplicados).
 */
const DESKTOP_QUERY = '(min-width: 1024px)';

function subscribe(onChange: () => void): () => void {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
