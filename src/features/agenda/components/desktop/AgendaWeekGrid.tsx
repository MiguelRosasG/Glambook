import type { MouseEvent } from 'react';
import { IconCalendarOff } from '@tabler/icons-react';
import { useAgendaWeek } from '../../hooks/useAgendaColumns';
import { PX_PER_MIN, SNAP_MIN, AppointmentCard, BlockCard } from './gridParts';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { dayLetter, dayNum, minutesToTime, todayStr } from '@/utils/dateUtils';
import { EmptyState } from '@/components/ui';
import type { Appointment, TimeBlock } from '@/types';

interface AgendaWeekGridProps {
  /** Cualquier fecha de la semana a mostrar (se pinta de lunes a domingo). */
  anchorDate: string;
  /** Filtro de profesional (null = todo el equipo). */
  employeeFilter: string | null;
  onSelectAppointment: (appointment: Appointment, date: string) => void;
  onSelectBlock: (block: TimeBlock, date: string) => void;
  /** Pinchar en un hueco libre: fecha + hora de ese punto. */
  onCreateAt: (date: string, time: string) => void;
}

/**
 * Rejilla de SEMANA (escritorio/tablet): 7 columnas de lunes a domingo con las
 * citas y bloqueos posicionados por hora. Los días cerrados salen atenuados y
 * no permiten crear. Las tarjetas se tiñen con el color de la profesional de
 * CADA cita (aquí las columnas son días, no profesionales).
 */
export function AgendaWeekGrid({
  anchorDate,
  employeeFilter,
  onSelectAppointment,
  onSelectBlock,
  onCreateAt,
}: AgendaWeekGridProps) {
  const { isWeekOpen, days, startMin, endMin } = useAgendaWeek(anchorDate, employeeFilter);
  const getEmployee = useEmployeesStore((s) => s.getEmployee);
  const today = todayStr();

  if (!isWeekOpen) {
    return (
      <EmptyState
        icon={<IconCalendarOff size={32} />}
        title="Semana cerrada"
        description="Ningún día de esta semana tiene horario laboral configurado"
      />
    );
  }

  const totalHeight = (endMin - startMin) * PX_PER_MIN;
  const hourMarks: number[] = [];
  for (let m = startMin; m <= endMin; m += 60) hourMarks.push(m);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowInDay = (date: string) => date === today && nowMinutes >= startMin && nowMinutes <= endMin;

  function handleDayClick(e: MouseEvent<HTMLDivElement>, date: string, isOpen: boolean) {
    if (!isOpen || e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let minute = startMin + (e.clientY - rect.top) / PX_PER_MIN;
    minute = Math.floor(minute / SNAP_MIN) * SNAP_MIN;
    minute = Math.max(startMin, Math.min(minute, endMin - SNAP_MIN));
    onCreateAt(date, minutesToTime(minute));
  }

  return (
    <div className="px-5 pb-6">
      <div className="overflow-x-auto rounded-glam-lg border border-border bg-bg-2">
        <div className="min-w-fit">
          {/* Cabecera: los 7 días */}
          <div className="flex border-b border-border">
            <div className="w-14 shrink-0" />
            {days.map((day) => {
              const isToday = day.date === today;
              return (
                <div
                  key={day.date}
                  className={[
                    'flex min-w-[130px] flex-1 basis-0 items-center justify-center gap-1.5 border-l border-border py-2.5',
                    day.isOpen ? '' : 'opacity-45',
                  ].join(' ')}
                >
                  <span className={['text-[11px] font-bold uppercase', isToday ? 'text-rose' : 'text-text-3'].join(' ')}>
                    {dayLetter(day.date)}
                  </span>
                  <span
                    className={[
                      'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[13px] font-bold',
                      isToday ? 'bg-rose text-white' : 'text-text',
                    ].join(' ')}
                  >
                    {dayNum(day.date)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex">
            {/* Regla horaria */}
            <div className="relative w-14 shrink-0" style={{ height: totalHeight }}>
              {hourMarks.map((m) => (
                <span
                  key={m}
                  className="absolute right-2 -translate-y-1/2 text-[11px] font-bold text-text-3"
                  style={{ top: (m - startMin) * PX_PER_MIN }}
                >
                  {minutesToTime(m)}
                </span>
              ))}
            </div>

            {/* 7 columnas de día con líneas de hora compartidas */}
            <div className="relative flex flex-1" style={{ height: totalHeight }}>
              {hourMarks.slice(1, -1).map((m) => (
                <div
                  key={m}
                  className="pointer-events-none absolute inset-x-0 border-t border-border"
                  style={{ top: (m - startMin) * PX_PER_MIN }}
                />
              ))}

              {days.map((day) => (
                <div
                  key={day.date}
                  className={[
                    'relative min-w-[130px] flex-1 basis-0 border-l border-border',
                    day.isOpen ? 'cursor-pointer' : 'bg-bg-3/50',
                  ].join(' ')}
                  onClick={(e) => handleDayClick(e, day.date, day.isOpen)}
                >
                  {day.items.map((item) =>
                    item.kind === 'appointment' ? (
                      <AppointmentCard
                        key={item.appointment.id}
                        item={item}
                        gridStartMin={startMin}
                        tintColor={
                          item.appointment.employeeId ? getEmployee(item.appointment.employeeId)?.color : undefined
                        }
                        onSelect={(a) => onSelectAppointment(a, day.date)}
                      />
                    ) : (
                      <BlockCard
                        key={`${item.block.id}-${item.startMin}`}
                        item={item}
                        gridStartMin={startMin}
                        onSelect={(b) => onSelectBlock(b, day.date)}
                      />
                    ),
                  )}

                  {showNowInDay(day.date) && (
                    <div
                      className="pointer-events-none absolute inset-x-0 z-[2]"
                      style={{ top: (nowMinutes - startMin) * PX_PER_MIN }}
                    >
                      <div className="h-[2px] bg-rose/70" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
