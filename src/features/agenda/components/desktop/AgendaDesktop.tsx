import {
  IconCalendarMonth,
  IconCalendarX,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
} from '@tabler/icons-react';
import { AgendaDayGrid } from './AgendaDayGrid';
import { AgendaWeekGrid } from './AgendaWeekGrid';
import { EmployeeFilterChips } from '../EmployeeFilterChips';
import { addDays, dateLabel, parseDate, startOfWeek, todayStr } from '@/utils/dateUtils';
import type { Appointment, TimeBlock } from '@/types';

type ViewMode = 'day' | 'week';

interface AgendaDesktopProps {
  date: string;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  appointmentCount: number;
  showCancelDay: boolean;
  onChangeDate: (date: string) => void;
  onOpenMonthPicker: () => void;
  onCancelDay: () => void;
  onAdd: () => void;
  onSelectAppointment: (appointment: Appointment) => void;
  onSelectBlock: (block: TimeBlock) => void;
  /** Vista día: hora + profesional de la columna pinchada. */
  onCreateAt: (time: string, employeeId: string | null) => void;
  /** Soltar una cita arrastrada en la vista día. */
  onDayDropAppointment: (
    appointment: Appointment,
    drop: { time: string; employeeId: string | null; duration: number },
  ) => void;
  /** Vista semana: filtro de profesional y creación con fecha. */
  weekFilter: string | null;
  onChangeWeekFilter: (employeeId: string | null) => void;
  onWeekSelectAppointment: (appointment: Appointment, date: string) => void;
  onWeekSelectBlock: (block: TimeBlock, date: string) => void;
  onWeekCreateAt: (date: string, time: string) => void;
  /** Soltar una cita arrastrada en la vista semana. */
  onWeekDropAppointment: (appointment: Appointment, drop: { date: string; time: string; duration: number }) => void;
}

/** "7 jul – 13 jul" para la barra en modo semana. */
function weekRangeLabel(anchorDate: string): string {
  const start = startOfWeek(anchorDate);
  const fmt = (s: string) => parseDate(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `${fmt(start)} – ${fmt(addDays(start, 6))}`;
}

/**
 * Agenda de escritorio: barra superior (Día/Semana, Hoy, flechas, selector de
 * fecha, acciones) y debajo la rejilla del modo activo. Toda la gestión
 * (drawers, handlers) sigue viviendo en AgendaView.
 */
export function AgendaDesktop({
  date,
  viewMode,
  onChangeViewMode,
  appointmentCount,
  showCancelDay,
  onChangeDate,
  onOpenMonthPicker,
  onCancelDay,
  onAdd,
  onSelectAppointment,
  onSelectBlock,
  onCreateAt,
  onDayDropAppointment,
  weekFilter,
  onChangeWeekFilter,
  onWeekSelectAppointment,
  onWeekSelectBlock,
  onWeekCreateAt,
  onWeekDropAppointment,
}: AgendaDesktopProps) {
  const isDay = viewMode === 'day';
  const isToday = date === todayStr();
  const step = isDay ? 1 : 7;

  const navButtonClass =
    'flex h-8 w-8 items-center justify-center rounded-glam bg-bg-3 text-text-2 transition-colors hover:bg-bg-4';
  const modeButtonClass = (active: boolean) =>
    [
      'rounded-[9px] px-3 py-1 text-[12px] font-bold transition-colors',
      active ? 'bg-bg-2 text-text shadow-glam' : 'text-text-3 hover:text-text-2',
    ].join(' ');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5">
        <div className="flex items-center gap-2">
          {/* Conmutador Día | Semana */}
          <div className="flex items-center gap-0.5 rounded-glam bg-bg-3 p-1">
            <button onClick={() => onChangeViewMode('day')} className={modeButtonClass(isDay)}>
              Día
            </button>
            <button onClick={() => onChangeViewMode('week')} className={modeButtonClass(!isDay)}>
              Semana
            </button>
          </div>

          <button
            onClick={() => onChangeDate(todayStr())}
            disabled={isDay && isToday}
            className={[
              'rounded-glam px-3 py-1.5 text-[12px] font-bold transition-colors',
              isDay && isToday ? 'bg-bg-3 text-text-3' : 'bg-bg-3 text-text hover:bg-bg-4',
            ].join(' ')}
          >
            Hoy
          </button>
          <button
            onClick={() => onChangeDate(addDays(date, -step))}
            className={navButtonClass}
            aria-label={isDay ? 'Día anterior' : 'Semana anterior'}
          >
            <IconChevronLeft size={16} />
          </button>
          <button
            onClick={() => onChangeDate(addDays(date, step))}
            className={navButtonClass}
            aria-label={isDay ? 'Día siguiente' : 'Semana siguiente'}
          >
            <IconChevronRight size={16} />
          </button>
          <button
            onClick={onOpenMonthPicker}
            className="flex items-center gap-1.5 rounded-glam bg-bg-3 px-2.5 py-1.5 font-display text-[15px] font-bold text-text transition-colors hover:bg-bg-4"
            aria-label="Ir a una fecha"
          >
            <IconCalendarMonth size={15} className="shrink-0 text-rose" />
            <span className="truncate">{isDay ? dateLabel(date) : weekRangeLabel(date)}</span>
            <IconChevronDown size={14} className="shrink-0 text-text-3" />
          </button>
          {isDay && (
            <span className="pl-1 text-[12px] text-text-3">
              {appointmentCount} cita{appointmentCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="flex shrink-0 gap-2">
          {isDay && showCancelDay && (
            <button
              onClick={onCancelDay}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-glam border-[1.5px] border-amber/40 bg-amber-dim px-3 py-1.5 text-[12px] font-bold text-amber"
            >
              <IconCalendarX size={14} className="shrink-0" /> Cancelar día
            </button>
          )}
          <button
            onClick={onAdd}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-glam bg-accent-grad px-3 py-1.5 text-[12px] font-bold text-white"
          >
            <IconPlus size={14} className="shrink-0" /> Añadir
          </button>
        </div>
      </div>

      {/* En semana las columnas son días, así que el filtro por profesional
          vuelve a tener sentido (en día lo hacen las columnas). */}
      {!isDay && <EmployeeFilterChips value={weekFilter} onChange={onChangeWeekFilter} />}

      {isDay ? (
        <AgendaDayGrid
          date={date}
          onSelectAppointment={onSelectAppointment}
          onSelectBlock={onSelectBlock}
          onCreateAt={onCreateAt}
          onDropAppointment={onDayDropAppointment}
        />
      ) : (
        <AgendaWeekGrid
          anchorDate={date}
          employeeFilter={weekFilter}
          onSelectAppointment={onWeekSelectAppointment}
          onSelectBlock={onWeekSelectBlock}
          onCreateAt={onWeekCreateAt}
          onDropAppointment={onWeekDropAppointment}
        />
      )}
    </div>
  );
}
