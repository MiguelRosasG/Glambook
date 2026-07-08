import { featureFlags, isNonProdEnv } from '@/config/featureFlags';

/**
 * Distintivo fijo que avisa de que la app NO está apuntando a la BBDD de
 * producción (modo int/pruebas). En producción no se muestra nada. Sirve para
 * no editar datos reales creyendo que estás en pruebas (o al revés).
 */
export function EnvBadge() {
  if (!isNonProdEnv) return null;

  return (
    // En escritorio (lg) va abajo a la derecha: la esquina inferior izquierda
    // la ocupa el pie del Sidebar (Ajustes) y el badge lo tapaba.
    <div className="pointer-events-none fixed bottom-2 left-2 z-[9999] rounded-full bg-amber px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-glam-lg lg:left-auto lg:right-2">
      {featureFlags.appEnv === 'int' ? 'Pruebas (int)' : featureFlags.appEnv}
    </div>
  );
}
