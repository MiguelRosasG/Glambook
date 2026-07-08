import { useRef, type MouseEvent } from 'react';
import { IconCalendarOff } from '@tabler/icons-react';
import { useAgendaWeek } from '../../hooks/useAgendaColumns';
import { PX_PER_MIN, SNAP_MIN, AppointmentCard, BlockCard, DragGhost } from './gridParts';
import { useGridDrag } from './useGridDrag';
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
  /** Soltar una tarjeta arrastrada: nueva fecha (columna destino), hora y duración. */
  onDropAppointment: (appointment: Appointment, drop: { date: string; time: string; duration: number }) => void;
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
  onDropAppointment,
}: AgendaWeekGridProps) {
  const { isWeekOpen, days, startMin, endMin } = useAgendaWeek(anchorDate, employeeFilter);
  const getEmployee = useEmployeesStore((s) => s.getEmployee);
  const today = todayStr();
  const columnsRef = useRef<HTMLDivElement>(null);
  const { drag, beginDrag, consumeClick } = useGridDrag({
    gridStartMin: startMin,
    gridEndMin: endMin,
    columnCount: days.length,
    columnsRef,
    onDrop: (appointment, drop) =>
      onDropAppointment(appointment, {
        date: drop.mode === 'move' ? days[drop.colIndex].date : appointment.date,
        time: minutesToTime(drop.startMin),
        duration: drop.durationMin,
      }),
  });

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

  function handleDayClick(e: MouseEvent<HTMLDivElement>, day: (typeof days)[number]) {
    // El click fantasma de soltar un arrastre no debe abrir "crear en hueco".
    if (consumeClick()) return;
    if (!day.isOpen || e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let minute = startMin + (e.clientY - rect.top) / PX_PER_MIN;
    minute = Math.floor(minute / SNAP_MIN) * SNAP_MIN;
    // Solo dentro del horario laboral DE ESE DÍA (las franjas sombreadas
    // fuera de horario no crean).
    if (day.workStartMin === null || day.workEndMin === null) return;
    if (minute < day.workStartMin || minute > day.workEndMin - SNAP_MIN) return;
    onCreateAt(day.date, minutesToTime(minute));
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
            <div ref={columnsRef} className="relative flex flex-1" style={{ height: totalHeight }}>
              {hourMarks.slice(1, -1).map((m) => (
                <div
                  key={m}
                  className="pointer-events-none absolute inset-x-0 border-t border-border"
                  style={{ top: (m - startMin) * PX_PER_MIN }}
                />
              ))}

              {days.map((day, colIndex) => (
                <div
                  key={day.date}
                  className={[
                    'relative min-w-[130px] flex-1 basis-0 border-l border-border',
                    day.isOpen ? 'cursor-pointer' : 'bg-bg-3/50',
                  ].join(' ')}
                  onClick={(e) => handleDayClick(e, day)}
                >
                  {/* Franjas fuera del horario laboral de ESTE día (la rejilla
                      usa el rango global de la semana): sombreadas como cerrado. */}
                  {day.isOpen && day.workStartMin !== null && day.workStartMin > startMin && (
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 bg-bg-3/50"
                      style={{ height: (day.workStartMin - startMin) * PX_PER_MIN }}
                    />
                  )}
                  {day.isOpen && day.workEndMin !== null && day.workEndMin < endMin && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bg-bg-3/50"
                      style={{ top: (day.workEndMin - startMin) * PX_PER_MIN, height: (endMin - day.workEndMin) * PX_PER_MIN }}
                    />
                  )}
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
                        onMovePointerDown={(e) => beginDrag(e, item.appointment, item.startMin, item.endMin, colIndex, 'move')}
                        onResizePointerDown={(e) => beginDrag(e, item.appointment, item.startMin, item.endMin, colIndex, 'resize')}
                        dimmed={drag?.appointment.id === item.appointment.id}
                        suppressClick={consumeClick}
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

              {drag && <DragGhost drag={drag} gridStartMin={startMin} columnCount={days.length} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
