import type { ReactNode } from 'react';
import { IconArrowLeft, IconSettings } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useConfigStore } from '@/store/useConfigStore';
import { SyncBadge } from './SyncBadge';

interface HeaderProps {
  title?: string;
  /** Acciones a la derecha (icono adicional, etc). Si no se pasa, solo se muestra el SyncBadge. */
  actions?: ReactNode;
  /** Si se pasa, sustituye el nombre del negocio por un botón de volver + título, sin fecha debajo (páginas de detalle). */
  onBack?: () => void;
}

/** "Miércoles, 8 de julio". La comparte el Sidebar de escritorio. */
export function todayLongLabel(): string {
  const raw = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Header superior fijo. En las pantallas principales muestra el nombre del
 * negocio y la fecha de hoy en formato largo, igual que .header-title h1/p
 * de la PWA original. En páginas de detalle (ej. ficha de cliente) muestra
 * un botón de volver en su lugar.
 *
 * En escritorio (>= lg) las pantallas principales NO tienen header: el
 * Sidebar ya lleva marca, fecha, Ajustes y SyncBadge. Solo se conserva en
 * páginas de detalle (onBack), donde el botón de volver sigue haciendo falta.
 */
export function Header({ title, actions, onBack }: HeaderProps) {
  const businessName = useConfigStore((s) => s.config.businessName);
  const navigate = useNavigate();

  return (
    <header
      className={['shrink-0 border-b border-border bg-bg-2', onBack ? '' : 'lg:hidden'].join(' ')}
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.875rem)' }}
    >
      <div className="mx-auto flex max-w-[560px] items-center justify-between px-5 pb-3.5 lg:max-w-[860px]">
      {onBack ? (
        <button onClick={onBack} className="flex items-center gap-2 text-text">
          <IconArrowLeft size={20} />
          <h1 className="font-display text-[18px] font-bold leading-tight">{title}</h1>
        </button>
      ) : (
        <div>
          <h1 className="font-display text-[18px] font-bold leading-tight text-text">{title ?? businessName}</h1>
          <p className="mt-1 text-[12px] text-text-3">{todayLongLabel()}</p>
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <SyncBadge />
        {actions}
        {!onBack && (
          <button
            onClick={() => navigate('/ajustes')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-bg-3 active:bg-bg-3"
            aria-label="Ajustes"
          >
            <IconSettings size={20} />
          </button>
        )}
      </div>
      </div>
    </header>
  );
}
