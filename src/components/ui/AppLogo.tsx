import { IconSparkles } from '@tabler/icons-react';
import type { ReactNode } from 'react';

/**
 * Distintivo de marca: badge redondeado con degradado rosa (mismo lenguaje que
 * el héroe de "Próxima cita" y el splash). Se usa como logo en las pantallas de
 * acceso para un arranque con más carácter que un icono suelto sobre el fondo.
 */
export function AppLogo({ size = 60, icon }: { size?: number; icon?: ReactNode }) {
  return (
    <div
      className="flex items-center justify-center rounded-glam-lg bg-gradient-to-br from-rose to-[#3d4d68] text-white shadow-glam-lg"
      style={{ width: size, height: size }}
    >
      {icon ?? <IconSparkles size={Math.round(size * 0.5)} stroke={1.75} />}
    </div>
  );
}
