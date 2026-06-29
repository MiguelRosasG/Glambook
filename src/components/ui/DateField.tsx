import { useState } from 'react';
import { IconCalendar, IconX } from '@tabler/icons-react';
import { BottomSheet } from './BottomSheet';
import { MiniCalendar } from './MiniCalendar';
import { parseDate } from '@/utils/dateUtils';

interface DateFieldProps {
  label?: string;
  /** Fecha en formato YYYY-MM-DD (o '' si vacía). */
  value: string;
  onChange: (date: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  /** Si true, muestra una X para borrar la fecha (campos opcionales como el cumpleaños). */
  clearable?: boolean;
  /** Si devuelve true, el día se muestra deshabilitado en el calendario (p. ej. días cerrados). */
  isDateDisabled?: (date: string) => boolean;
}

function formatLong(dateStr: string): string {
  return parseDate(dateStr).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Campo de fecha propio: trigger estilado + calendario (MiniCalendar) en un
 * BottomSheet que sube desde abajo. Sustituye al <input type="date"> nativo,
 * cuyo calendario lo pinta el sistema.
 */
export function DateField({ label, value, onChange, placeholder = 'Selecciona fecha', hint, error, clearable, isDateDisabled }: DateFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-3.5">
      {label && <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={[
          'flex w-full items-center gap-2 rounded-glam border-[1.5px] px-3.5 py-3 text-left font-sans text-[15px]',
          'transition-colors focus:outline-none',
          open ? 'border-rose bg-bg-2' : error ? 'border-red bg-bg-3' : 'border-transparent bg-bg-3',
        ].join(' ')}
      >
        <IconCalendar size={17} className="shrink-0 text-text-3" />
        <span className={['flex-1 truncate', value ? 'text-text' : 'text-text-3'].join(' ')}>
          {value ? formatLong(value) : placeholder}
        </span>
        {clearable && value && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Borrar fecha"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
              setOpen(false);
            }}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-text-3 hover:bg-bg-4 hover:text-text"
          >
            <IconX size={14} />
          </span>
        )}
      </button>
      {error ? <p className="mt-1 text-[11px] text-red">{error}</p> : hint ? <p className="mt-1 text-[11px] text-text-3">{hint}</p> : null}

      <BottomSheet open={open} onClose={() => setOpen(false)} title={label ?? 'Selecciona fecha'}>
        <div className="px-2 py-1">
          <MiniCalendar
            key={value}
            value={value}
            isDateDisabled={isDateDisabled}
            onSelect={(date) => {
              onChange(date);
              setOpen(false);
            }}
          />
        </div>
      </BottomSheet>
    </div>
  );
}
