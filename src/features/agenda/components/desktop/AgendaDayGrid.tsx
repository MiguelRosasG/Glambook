import { useRef, type MouseEvent } from 'react';
import { IconCalendarOff, IconUsers } from '@tabler/icons-react';
import { useAgendaColumns, type AgendaColumnData } from '../../hooks/useAgendaColumns';
import { PX_PER_MIN, SNAP_MIN, AppointmentCard, BlockCard, DragGhost } from './gridParts';
import { useGridDrag } from './useGridDrag';
import { useClientsStore } from '@/store/useClientsStore';
import { minutesToTime, todayStr } from '@/utils/dateUtils';
import { employeeShortName } from '@/utils/employees';
import { Avatar, EmptyState } from '@/components/ui';
import type { Appointment, TimeBlock } from '@/types';

interface AgendaDayGridProps {
  date: string;
  onSelectAppointment: (appointment: Appointment) => void;
  onSelectBlock: (block: TimeBlock) => void;
  /** Pinchar en un hueco libre de una columna: hora + profesional de esa columna. */
  onCreateAt: (time: string, employeeId: string | null) => void;
  /** Soltar una tarjeta arrastrada: nueva hora/duración y profesional de la columna destino. */
  onDropAppointment: (
    appointment: Appointment,
    drop: { time: string; employeeId: string | null; duration: number },
  ) => void;
}

function ColumnHeader({ column }: { column: AgendaColumnData }) {
  const employee = column.employee;
  return (
    <div className="flex min-w-0 items-center justify-center gap-2 px-2 py-2.5">
      {employee ? (
        <>
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
            style={{ background: employee.color }}
          >
            {employee.name.trim().charAt(0).toUpperCase()}
          </span>
          <span className="truncate text-[13px] font-bold text-text">{employeeShortName(employee.name)}</span>
        </>
      ) : (
        <>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-bg-4 text-text-3">
            <IconUsers size={14} />
          </span>
          <span className="truncate text-[13px] font-bold text-text-2">Sin asignar</span>
        </>
      )}
    </div>
  );
}

/**
 * Rejilla del día en columnas por profesional (escritorio): regla horaria a la
 * izquierda, una columna por profesional activa (+ "Sin asignar" si hay citas
 * así; columna única si no hay equipo), tarjetas posicionadas por hora con
 * altura proporcional a la duración, y línea de "ahora" si es hoy.
 */
export function AgendaDayGrid({
  date,
  onSelectAppointment,
  onSelectBlock,
  onCreateAt,
  onDropAppointment,
}: AgendaDayGridProps) {
  const { isDayOpen, hasTeam, columns, cancelledAppointments, startMin, endMin } = useAgendaColumns(date);
  const getClient = useClientsStore((s) => s.getClient);
  const columnsRef = useRef<HTMLDivElement>(null);
  const { drag, beginDrag, consumeClick } = useGridDrag({
    gridStartMin: startMin,
    gridEndMin: endMin,
    columnCount: columns.length,
    columnsRef,
    onDrop: (appointment, drop) =>
      onDropAppointment(appointment, {
        time: minutesToTime(drop.startMin),
        employeeId: drop.mode === 'move' ? (columns[drop.colIndex]?.employee?.id ?? null) : appointment.employeeId,
        duration: drop.durationMin,
      }),
  });

  if (!isDayOpen) {
    return (
      <EmptyState
        icon={<IconCalendarOff size={32} />}
        title="Día cerrado"
        description="Este día no tiene horario laboral configurado"
      />
    );
  }

  const totalHeight = (endMin - startMin) * PX_PER_MIN;
  const hourMarks: number[] = [];
  for (let m = startMin; m <= endMin; m += 60) hourMarks.push(m);

  const now = new Date();
  const nowMinutes = date === todayStr() ? now.getHours() * 60 + now.getMinutes() : null;
  const showNow = nowMinutes !== null && nowMinutes >= startMin && nowMinutes <= endMin;

  function handleColumnClick(e: MouseEvent<HTMLDivElement>, employeeId: string | null) {
    // El click fantasma de soltar un arrastre no debe abrir "crear en hueco".
    if (consumeClick()) return;
    // Solo el fondo de la columna: los clics en tarjetas tienen su propio handler.
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let minute = startMin + (e.clientY - rect.top) / PX_PER_MIN;
    minute = Math.floor(minute / SNAP_MIN) * SNAP_MIN;
    minute = Math.max(startMin, Math.min(minute, endMin - SNAP_MIN));
    onCreateAt(minutesToTime(minute), employeeId);
  }

  return (
    <div className="px-5 pb-6">
      <div className="overflow-x-auto rounded-glam-lg border border-border bg-bg-2">
        <div className="min-w-fit">
          {hasTeam && (
            <div className="flex border-b border-border">
              <div className="w-14 shrink-0" />
              {columns.map((col) => (
                <div key={col.key} className="min-w-[190px] flex-1 basis-0 border-l border-border">
                  <ColumnHeader column={col} />
                </div>
              ))}
            </div>
          )}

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
              {showNow && nowMinutes !== null && (
                <span
                  className="absolute right-1 z-[2] -translate-y-1/2 rounded-full bg-rose px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
                  style={{ top: (nowMinutes - startMin) * PX_PER_MIN }}
                >
                  {minutesToTime(nowMinutes)}
                </span>
              )}
            </div>

            {/* Columnas con líneas de hora compartidas */}
            <div ref={columnsRef} className="relative flex flex-1" style={{ height: totalHeight }}>
              {hourMarks.slice(1, -1).map((m) => (
                <div
                  key={m}
                  className="pointer-events-none absolute inset-x-0 border-t border-border"
                  style={{ top: (m - startMin) * PX_PER_MIN }}
                />
              ))}

              {columns.map((col, colIndex) => (
                <div
                  key={col.key}
                  className="relative min-w-[190px] flex-1 basis-0 cursor-pointer border-l border-border"
                  onClick={(e) => handleColumnClick(e, col.employee?.id ?? null)}
                >
                  {col.items.map((item) =>
                    item.kind === 'appointment' ? (
                      <AppointmentCard
                        key={item.appointment.id}
                        item={item}
                        gridStartMin={startMin}
                        tintColor={col.employee?.color}
                        onSelect={onSelectAppointment}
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
                        onSelect={onSelectBlock}
                      />
                    ),
                  )}
                </div>
              ))}

              {drag && <DragGhost drag={drag} gridStartMin={startMin} columnCount={columns.length} />}

              {showNow && nowMinutes !== null && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-[2]"
                  style={{ top: (nowMinutes - startMin) * PX_PER_MIN }}
                >
                  <div className="h-[2px] bg-rose/70" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {cancelledAppointments.length > 0 && (
        <div className="mt-5">
          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-text-3">
            Canceladas ({cancelledAppointments.length})
          </h4>
          <div className="flex flex-wrap gap-2 opacity-60">
            {cancelledAppointments.map((a) => {
              const client = getClient(a.clientId);
              return (
                <button
                  key={a.id}
                  onClick={() => onSelectAppointment(a)}
                  className="flex items-center gap-2.5 rounded-glam border border-border bg-bg-3 px-3 py-2 text-left"
                >
                  <Avatar name={client?.name ?? '?'} color={client?.color} size="sm" />
                  <span className="text-[13px] font-bold text-text-2 line-through">
                    {client?.name ?? 'Cliente eliminado'}
                  </span>
                  <span className="text-[11px] text-text-3">{a.time}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
