import type { ReactNode } from 'react';
import { IconChevronRight } from '@tabler/icons-react';

interface SettingsRowProps {
  icon: ReactNode;
  /** Color base (hex) para el recuadro del icono: fondo tintado + icono. */
  iconColor: string;
  title: string;
  subtitle?: string;
  /** Elemento a la derecha (badge, switch...). Si no se pasa y hay onClick, se muestra un chevron. */
  trailing?: ReactNode;
  onClick?: () => void;
}

/**
 * Fila reutilizable de Ajustes: recuadro de icono tintado + título + subtítulo
 * + elemento a la derecha. Pensada para agruparse dentro de <SettingsGroup>.
 */
export function SettingsRow({ icon, iconColor, title, subtitle, trailing, onClick }: SettingsRowProps) {
  const interactive = typeof onClick === 'function';
  const Tag = interactive ? 'button' : 'div';

  return (
    <Tag
      onClick={onClick}
      className={[
        'flex w-full items-center gap-3.5 px-4 py-3.5 text-left',
        interactive ? 'transition-colors active:bg-bg-3' : '',
      ].join(' ')}
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-glam"
        style={{ background: `${iconColor}1a`, color: iconColor }}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-bold text-text">{title}</div>
        {subtitle && <div className="mt-0.5 truncate text-[12px] text-text-3">{subtitle}</div>}
      </div>
      {trailing ?? (interactive && <IconChevronRight size={18} className="shrink-0 text-text-3" />)}
    </Tag>
  );
}
