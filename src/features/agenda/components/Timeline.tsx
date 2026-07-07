import { Fragment } from 'react';
import { IconPlus, IconCalendarOff, IconLock, IconRepeat } from '@tabler/icons-react';
import { useDayTimeline } from '../hooks/useDayTimeline';
import { recurrenceLabel } from '@/utils/blocks';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useConfigStore } from '@/store/useConfigStore';
import { Avatar, EmptyState } from '@/components/ui';
import { minutesToTime, minutesToHM, todayStr } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/formatters';
import { employeeShortName } from '@/utils/employees';
import type { Appointment, TimeBlock } from '@/types';

const STATUS_BORDER: Record<string, string> = {
  confirmed: 'border-l-green',
  pending: 'border-l-amber',
  completed: 'border-l-blue',
  cancelled: 'border-l-red',
  noshow: 'border-l-text-3',
  reschedule: 'border-l-purple',
};

const STATUS_BADGE: Record<string, string> = {
  confirmed: 'bg-green-dim text-green',
  pending: 'bg-amber-dim text-amber',
  completed: 'bg-blue-dim text-blue',
  cancelled: 'bg-red-dim text-red',
  noshow: 'bg-bg-4 text-text-3',
  reschedule: 'bg-purple-dim text-purple',
};

const STATUS_LABEL: Record<string, string> = {
  confirmed: 'Confirmada',
  pending: 'Pendiente',
  completed: 'Completada',
  cancelled: 'Cancelada',
  noshow: 'No show',
  reschedule: 'Reagendar',
};

interface TimelineProps {
  date: string;
  /** Filtro de profesional de la Agenda (null = todo el equipo). */
  employeeFilter?: string | null;
  onSelectAppointment: (appointment: Appointment) => void;
  onSelectBlock: (block: TimeBlock) => void;
  onCreateAtTime: (time: string) => void;
}

function NowIndicator({ minutes }: { minutes: number }) {
  return (
    <div className="flex gap-3 py-1">
      <div className="flex w-11 shrink-0 items-center justify-end">
        <span className="text-[11px] font-bold leading-none text-rose">{minutesToTime(minutes)}</span>
      </div>
      <div className="flex w-0.5 shrink-0 items-center justify-center overflow-visible">
        <span className="h-2.5 w-2.5 rounded-full bg-rose" />
      </div>
      <div className="flex flex-1 items-center">
        <div className="h-px w-full bg-rose/30" />
      </div>
    </div>
  );
}

export function Timeline({ date, employeeFilter = null, onSelectAppointment, onSelectBlock, onCreateAtTime }: TimelineProps) {
  const { entries, cancelledAppointments, isDayOpen } = useDayTimeline(date, employeeFilter);
  const getClient = useClientsStore((s) => s.getClient);
  const getService = useServicesStore((s) => s.getService);
  const getEmployee = useEmployeesStore((s) => s.getEmployee);
  const currency = useConfigStore((s) => s.config.currency);

  const now = new Date();
  const nowMinutes = date === todayStr()
    ? now.getHours() * 60 + now.getMinutes()
    : null;

  if (!isDayOpen) {
    return (
      <EmptyState
        icon={<IconCalendarOff size={32} />}
        title="Día cerrado"
        description="Este día no tiene horario laboral configurado"
      />
    );
  }

  // Posición de la línea de "ahora": antes de la primera entrada que empieza
  // después de la hora actual. Como los huecos libres rellenan todo el día,
  // las entradas son contiguas y la hora actual casi siempre cae DENTRO de una
  // (no en un hueco), así que basta con buscar la siguiente entrada por venir.
  // entries.length = la hora actual ya pasó la última entrada (tras el cierre).
  let nowIndicatorIndex = -1;
  if (nowMinutes !== null && entries.length > 0) {
    const idx = entries.findIndex((e) => e.startMin > nowMinutes);
    nowIndicatorIndex = idx === -1 ? entries.length : idx;
  }

  return (
    <div className="px-5 pb-6">
      <div className="flex flex-col">
        {entries.map((entry, i) => {
          const isLast = i === entries.length - 1;
          const showNowBefore = i === nowIndicatorIndex;

          if (entry.type === 'free') {
            const durMins = entry.endMin - entry.startMin;
            return (
              <Fragment key={`free-${entry.startMin}`}>
                {showNowBefore && nowMinutes !== null && <NowIndicator minutes={nowMinutes} />}
                <div className="flex gap-3">
                  <div className="flex w-11 shrink-0 flex-col items-end pt-3.5">
                    <span className="text-[11px] font-bold text-text-3">{minutesToTime(entry.startMin)}</span>
                  </div>
                  <div className="flex w-0.5 shrink-0 flex-col items-center">
                    <span className={['w-0.5 flex-1', isLast ? 'bg-transparent' : 'bg-border'].join(' ')} />
                  </div>
                  <div className="flex-1 py-2">
                    <button
                      onClick={() => onCreateAtTime(minutesToTime(entry.startMin))}
                      className="group flex w-full items-center justify-between rounded-glam border-[1.5px] border-dashed border-border bg-bg-2 px-3 py-2.5 text-left transition-colors active:border-rose active:bg-bg-3"
                    >
                      <div>
                        <div className="text-[13px] font-bold text-text-3">
                          Hueco libre · hasta las {minutesToTime(entry.endMin)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-text-3">
                          {minutesToHM(durMins)} libre
                        </div>
                      </div>
                      <IconPlus size={18} className="shrink-0 text-text-3 transition-colors group-active:text-rose" />
                    </button>
                  </div>
                </div>
              </Fragment>
            );
          }

          if (entry.type === 'block') {
            const block = entry.block;
            const blockEmployee = block.employeeId ? getEmployee(block.employeeId) : undefined;
            return (
              <Fragment key={block.id}>
                {showNowBefore && nowMinutes !== null && <NowIndicator minutes={nowMinutes} />}
                <div className="flex gap-3">
                  <div className="flex w-11 shrink-0 flex-col items-end pt-3.5">
                    <span className="text-[11px] font-bold text-text-3">{minutesToTime(entry.startMin)}</span>
                  </div>
                  <div className="flex w-0.5 shrink-0 flex-col items-center">
                    <span className={['w-0.5 flex-1', isLast ? 'bg-transparent' : 'bg-border-2'].join(' ')} />
                  </div>
                  <div className="min-w-0 flex-1 py-2">
                    <button
                      onClick={() => onSelectBlock(block)}
                      className="flex w-full items-center gap-2.5 rounded-glam border border-border bg-bg-3 px-3 py-2.5 text-left transition-colors active:bg-bg-4"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(45deg, transparent, transparent 6px, var(--color-border) 6px, var(--color-border) 7px)',
                      }}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-glam bg-bg-4 text-text-3">
                        <IconLock size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="break-words text-[14px] font-bold leading-tight text-text-2 [overflow-wrap:anywhere]">
                          {block.reason || 'Bloqueado'}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-text-3">
                          <span className="truncate">
                            {minutesToTime(entry.startMin)} - {minutesToTime(entry.endMin)} · {minutesToHM(entry.endMin - entry.startMin)}
                          </span>
                          {block.recurrence && block.recurrence.length > 0 && (
                            <span className="flex shrink-0 items-center gap-0.5 font-bold text-rose">
                              <IconRepeat size={12} /> {recurrenceLabel(block.recurrence)}
                            </span>
                          )}
                          {blockEmployee && (
                            <span className="flex shrink-0 items-center gap-1 font-bold" style={{ color: blockEmployee.color }}>
                              <span className="h-2 w-2 rounded-full" style={{ background: blockEmployee.color }} />
                              {employeeShortName(blockEmployee.name)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </Fragment>
            );
          }

          const { appointment } = entry;
          const client = getClient(appointment.clientId);
          const service = getService(appointment.serviceId);
          const employee = appointment.employeeId ? getEmployee(appointment.employeeId) : undefined;

          return (
            <Fragment key={appointment.id}>
              {showNowBefore && nowMinutes !== null && <NowIndicator minutes={nowMinutes} />}
              <div className="flex gap-3">
                <div className="flex w-11 shrink-0 flex-col items-end pt-3.5">
                  <span className="text-[11px] font-bold text-text-3">{minutesToTime(entry.startMin)}</span>
                </div>
                <div className="flex w-0.5 shrink-0 flex-col items-center">
                  <span className={['w-0.5 flex-1', isLast ? 'bg-transparent' : 'bg-rose'].join(' ')} />
                </div>
                <div className="min-w-0 flex-1 py-2">
                  <button
                    onClick={() => onSelectAppointment(appointment)}
                    className={[
                      'flex w-full items-center gap-2.5 rounded-glam border border-l-[3px] border-border bg-bg-2 px-3 py-2.5 text-left transition-colors active:bg-bg-3',
                      STATUS_BORDER[appointment.status],
                    ].join(' ')}
                  >
                    <Avatar name={client?.name ?? '?'} color={client?.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="break-words text-[14px] font-bold leading-tight text-text [overflow-wrap:anywhere]">
                        {client?.name ?? 'Cliente eliminado'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-text-3">
                        <span className="truncate">
                          {service?.name ?? '—'} · {minutesToHM(appointment.duration)}
                        </span>
                        {employee && (
                          <span className="flex shrink-0 items-center gap-1 font-bold" style={{ color: employee.color }}>
                            <span className="h-2 w-2 rounded-full" style={{ background: employee.color }} />
                            {employeeShortName(employee.name)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className={['whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold', STATUS_BADGE[appointment.status]].join(' ')}>
                        {STATUS_LABEL[appointment.status]}
                      </span>
                      <span className="whitespace-nowrap text-[12px] font-bold text-text-2">
                        {formatCurrency(appointment.price, currency)}
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </Fragment>
          );
        })}

        {/* Línea de "ahora" tras la última entrada (la hora actual ya pasó el cierre) */}
        {nowMinutes !== null && nowIndicatorIndex === entries.length && (
          <NowIndicator minutes={nowMinutes} />
        )}
      </div>

      {cancelledAppointments.length > 0 && (
        <div className="mt-5">
          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-text-3">
            Canceladas ({cancelledAppointments.length})
          </h4>
          <div className="flex flex-col gap-2 opacity-60">
            {cancelledAppointments.map((a) => {
              const client = getClient(a.clientId);
              return (
                <button
                  key={a.id}
                  onClick={() => onSelectAppointment(a)}
                  className="flex items-center gap-2.5 rounded-glam border border-border bg-bg-3 px-3 py-2 text-left"
                >
                  <Avatar name={client?.name ?? '?'} color={client?.color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-bold text-text-2 line-through">
                      {client?.name ?? 'Cliente eliminado'}
                    </div>
                  </div>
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
