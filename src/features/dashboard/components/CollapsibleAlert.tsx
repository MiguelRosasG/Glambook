import { useState, type ReactNode } from 'react';
import { IconChevronDown } from '@tabler/icons-react';

interface CollapsibleAlertProps {
  /** Icono de la categoría (su color lo da iconClass). */
  icon: ReactNode;
  /** Clases de color del chip del icono, p. ej. 'text-green bg-green-dim'. */
  iconClass: string;
  title: string;
  subtitle: ReactNode;
  /** Contenido que se muestra al desplegar. */
  children: ReactNode;
}

/**
 * Fila de alerta plegable del Inicio. Todas las alertas (recordatorios,
 * reagendar, cumpleaños, recuperar) comparten esta misma estructura slim y
 * neutra; el color solo vive en el chip del icono, para bajar el ruido visual.
 *
 * No dibuja su propia tarjeta: se renderiza como una fila dentro del bloque
 * común "Avisos" (ver TodayAlerts), que agrupa todas las alertas en una sola
 * tarjeta con separadores para no apilar cuatro cajas sueltas.
 */
export function CollapsibleAlert({ icon, iconClass, title, subtitle, children }: CollapsibleAlertProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <button onClick={() => setExpanded((e) => !e)} className="flex w-full items-center gap-3 p-3 text-left">
        <div className={['flex h-9 w-9 shrink-0 items-center justify-center rounded-glam', iconClass].join(' ')}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold text-text">{title}</div>
          <div className="mt-0.5 truncate text-[12px] text-text-3">{subtitle}</div>
        </div>
        <IconChevronDown
          size={16}
          className={['shrink-0 text-text-3 transition-transform', expanded ? 'rotate-180' : ''].join(' ')}
        />
      </button>
      {expanded && <div className="border-t border-border px-2 py-2">{children}</div>}
    </div>
  );
}
