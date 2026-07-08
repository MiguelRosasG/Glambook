import { timeToMinutes } from './dateUtils';
import { blocksForDate } from './blocks';
import { occupiesSameAgenda } from './employees';
import type { Appointment, TimeBlock } from '@/types';

interface AgendaConflictArgs {
  appointments: Appointment[];
  blocks: TimeBlock[];
  date: string;
  startMin: number;
  endMin: number;
  /** Agenda destino: null = sin asignar (ocupa a todo el negocio). */
  employeeId: string | null;
  /** Al mover/editar una cita, ella misma no cuenta como conflicto. */
  excludeAppointmentId?: string;
}

/**
 * ¿Chocaría una ocupación [startMin, endMin) de ese día y agenda con alguna
 * cita activa o bloqueo? Es LA comprobación de solape por duración de la app
 * (la del store cubre solo la hora exacta de inicio): la comparten el
 * formulario de cita y el arrastre de la rejilla de escritorio. Solo compiten
 * ocupaciones que comparten agenda (occupiesSameAgenda).
 */
export function hasAgendaConflict({
  appointments,
  blocks,
  date,
  startMin,
  endMin,
  employeeId,
  excludeAppointmentId,
}: AgendaConflictArgs): boolean {
  const busyRanges = [
    ...appointments
      .filter(
        (a) =>
          a.date === date &&
          a.id !== excludeAppointmentId &&
          a.status !== 'cancelled' &&
          a.status !== 'noshow' &&
          occupiesSameAgenda(a.employeeId, employeeId),
      )
      .map((a) => ({ start: timeToMinutes(a.time), end: timeToMinutes(a.time) + (a.duration || 60) })),
    ...blocksForDate(blocks, date)
      .filter((b) => occupiesSameAgenda(b.employeeId, employeeId))
      .map((b) => ({ start: timeToMinutes(b.start), end: timeToMinutes(b.end) })),
  ];
  return busyRanges.some((r) => startMin < r.end && endMin > r.start);
}
