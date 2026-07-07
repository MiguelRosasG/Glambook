import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useBlocksStore } from '@/store/useBlocksStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { timeToMinutes, minutesToTime } from '@/utils/dateUtils';
import { blocksForDate } from '@/utils/blocks';
import { occupiesSameAgenda } from '@/utils/employees';
import type { Appointment, TimeBlock } from '@/types';

export type TimelineEntry =
  | { type: 'appointment'; appointment: Appointment; startMin: number; endMin: number }
  | { type: 'block'; block: TimeBlock; startMin: number; endMin: number }
  | { type: 'free'; startMin: number; endMin: number };

/**
 * Hook que calcula la línea de tiempo de un día: citas colocadas en su
 * franja horaria real y los huecos libres entre ellas, calculados a partir
 * del horario laboral configurado. Esta es la lógica central de la
 * "Vista de huecos libres" (feature 4 de la lista de prioridades media).
 *
 * `employeeFilter` (filtro de la Agenda): null = todo el equipo; un id = solo
 * la agenda de esa profesional. Su vista incluye lo "sin asignar" (ocupa a
 * todas) y los huecos libres son los SUYOS: un hueco ocupado por otra
 * profesional aparece libre para ella.
 *
 * Bloqueos en "Todas": solo los del negocio entero (employeeId null). Los
 * personales de cada profesional (su médico, su descanso) ensuciarían el feed
 * general con equipo grande; se ven en su propia pestaña.
 */
export function useDayTimeline(date: string, employeeFilter: string | null = null) {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const blocks = useBlocksStore((s) => s.blocks);
  const { getWorkingDay } = useWorkingHours();

  return useMemo(() => {
    const allAppointments = appointments
      .filter((a) => a.date === date && (!employeeFilter || occupiesSameAgenda(a.employeeId, employeeFilter)))
      .sort((a, b) => a.time.localeCompare(b.time));
    const workingDay = getWorkingDay(date);

    // Las citas canceladas se muestran agrupadas aparte, no ocupan hueco en el timeline.
    const activeAppointments = allAppointments.filter((a) => a.status !== 'cancelled');
    const cancelledAppointments = allAppointments.filter((a) => a.status === 'cancelled');

    if (!workingDay) {
      return { entries: [] as TimelineEntry[], cancelledAppointments, isDayOpen: false };
    }

    const dayStart = timeToMinutes(workingDay.start);
    const dayEnd = timeToMinutes(workingDay.end);

    // Citas y bloqueos ocupan hueco por igual; se mezclan y ordenan por hora de
    // inicio para calcular los huecos libres alrededor de ambos.
    const dayBlocks = blocksForDate(blocks, date).filter((b) =>
      employeeFilter ? occupiesSameAgenda(b.employeeId, employeeFilter) : !b.employeeId,
    );
    const occupiers: TimelineEntry[] = [
      ...activeAppointments.map((a) => ({
        type: 'appointment' as const,
        appointment: a,
        startMin: timeToMinutes(a.time),
        endMin: timeToMinutes(a.time) + (a.duration || 60),
      })),
      ...dayBlocks.map((b) => ({
        type: 'block' as const,
        block: b,
        startMin: timeToMinutes(b.start),
        endMin: timeToMinutes(b.end),
      })),
    ].sort((x, y) => x.startMin - y.startMin || x.endMin - y.endMin);

    const entries: TimelineEntry[] = [];
    let cursor = dayStart;

    for (const occ of occupiers) {
      if (occ.startMin > cursor) {
        entries.push({ type: 'free', startMin: cursor, endMin: occ.startMin });
      }
      entries.push(occ);
      cursor = Math.max(cursor, occ.endMin);
    }

    if (cursor < dayEnd) {
      entries.push({ type: 'free', startMin: cursor, endMin: dayEnd });
    }

    return { entries, cancelledAppointments, isDayOpen: true };
  }, [appointments, blocks, date, employeeFilter, getWorkingDay]);
}

/** Convierte un rango de minutos a una etiqueta legible: "10:00 - 11:30 (1h 30min)". */
export function freeSlotLabel(startMin: number, endMin: number): { range: string; duration: string } {
  const duration = endMin - startMin;
  const h = Math.floor(duration / 60);
  const m = duration % 60;
  const durationLabel = h === 0 ? `${m}min` : m === 0 ? `${h}h` : `${h}h ${m}min`;
  return { range: `${minutesToTime(startMin)} - ${minutesToTime(endMin)}`, duration: durationLabel };
}
