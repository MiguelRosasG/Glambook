import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: ReactNode;
}

/**
 * Chip seleccionable, usado para motivos rápidos de cancelación/reagendar,
 * selector de semanas en "repetir cita", y disponibilidad de cliente.
 */
export function Chip({ active = false, className = '', children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      className={[
        'rounded-full border-[1.5px] px-3 py-1.5 font-sans text-[12px] font-bold transition-colors',
        active ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2 hover:bg-bg-4',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}

interface BadgeProps {
  children: ReactNode;
  color?: string;
  bg?: string;
  className?: string;
}

/** Badge no interactivo (solo lectura), para estados de cita, disponibilidad, etc. */
export function Badge({ children, color, bg, className = '' }: BadgeProps) {
  return (
    <span
      className={['inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold', className].join(
        ' ',
      )}
      style={{ color, background: bg }}
    >
      {children}
    </span>
  );
}
