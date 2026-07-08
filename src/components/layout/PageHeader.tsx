import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Acciones a la derecha (botón primario de la vista, filtros...). */
  actions?: ReactNode;
}

/**
 * Cabecera de página de ESCRITORIO: título grande + acciones alineadas a la
 * derecha. Es lo que da estructura de "aplicación web" a cada vista (en móvil
 * no existe; ahí manda el Header compacto del shell). La usan las
 * composiciones de escritorio de cada vista, que solo se montan en lg.
 */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4 px-5 pb-1 pt-2">
      <div className="min-w-0">
        <h1 className="truncate font-display text-[26px] font-bold leading-tight text-text">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-text-3">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
