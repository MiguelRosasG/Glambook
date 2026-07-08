import {
  IconCalendarMonth,
  IconCalendarX,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
} from '@tabler/icons-react';
import { AgendaDayGrid } from './AgendaDayGrid';
import { addDays, dateLabel, todayStr } from '@/utils/dateUtils';
import type { Appointment, TimeBlock } from '@/types';

interface AgendaDesktopProps {
  date: string;
  appointmentCount: number;
  showCancelDay: boolean;
  onChangeDate: (date: string) => void;
  onOpenMonthPicker: () => void;
  onCancelDay: () => void;
  onAdd: () => void;
  onSelectAppointment: (appointment: Appointment) => void;
  onSelectBlock: (block: TimeBlock) => void;
  onCreateAt: (time: string, employeeId: string | null) => void;
}

/**
 * Agenda de escritorio: barra de fecha (Hoy, flechas de día, selector de mes)
 * con las acciones del día a la derecha, y debajo la rejilla en columnas por
 * profesional. Sustituye en lg al conjunto DayStrip + chips + Timeline del
 * móvil; toda la gestión (drawers, handlers) sigue viviendo en AgendaView.
 */
export function AgendaDesktop({
  date,
  appointmentCount,
  showCancelDay,
  onChangeDate,
  onOpenMonthPicker,
  onCancelDay,
  onAdd,
  onSelectAppointment,
  onSelectBlock,
  onCreateAt,
}: AgendaDesktopProps) {
  const isToday = date === todayStr();

  const navButtonClass =
    'flex h-8 w-8 items-center justify-center rounded-glam bg-bg-3 text-text-2 transition-colors hover:bg-bg-4';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onChangeDate(todayStr())}
            disabled={isToday}
            className={[
              'rounded-glam px-3 py-1.5 text-[12px] font-bold transition-colors',
              isToday ? 'bg-bg-3 text-text-3' : 'bg-bg-3 text-text hover:bg-bg-4',
            ].join(' ')}
          >
            Hoy
          </button>
          <button onClick={() => onChangeDate(addDays(date, -1))} className={navButtonClass} aria-label="Día anterior">
            <IconChevronLeft size={16} />
          </button>
          <button onClick={() => onChangeDate(addDays(date, 1))} className={navButtonClass} aria-label="Día siguiente">
            <IconChevronRight size={16} />
          </button>
          <button
            onClick={onOpenMonthPicker}
            className="flex items-center gap-1.5 rounded-glam bg-bg-3 px-2.5 py-1.5 font-display text-[15px] font-bold text-text transition-colors hover:bg-bg-4"
            aria-label="Ir a una fecha"
          >
            <IconCalendarMonth size={15} className="shrink-0 text-rose" />
            <span className="truncate">{dateLabel(date)}</span>
            <IconChevronDown size={14} className="shrink-0 text-text-3" />
          </button>
          <span className="pl-1 text-[12px] text-text-3">
            {appointmentCount} cita{appointmentCount !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex shrink-0 gap-2">
          {showCancelDay && (
            <button
              onClick={onCancelDay}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-glam border-[1.5px] border-amber/40 bg-amber-dim px-3 py-1.5 text-[12px] font-bold text-amber"
            >
              <IconCalendarX size={14} className="shrink-0" /> Cancelar día
            </button>
          )}
          <button
            onClick={onAdd}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-glam bg-rose px-3 py-1.5 text-[12px] font-bold text-white"
          >
            <IconPlus size={14} className="shrink-0" /> Añadir
          </button>
        </div>
      </div>

      <AgendaDayGrid
        date={date}
        onSelectAppointment={onSelectAppointment}
        onSelectBlock={onSelectBlock}
        onCreateAt={onCreateAt}
      />
    </div>
  );
}
