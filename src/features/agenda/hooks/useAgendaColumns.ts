import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useBlocksStore } from '@/store/useBlocksStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { addDays, startOfWeek, timeToMinutes } from '@/utils/dateUtils';
import { blocksForDate } from '@/utils/blocks';
import { occupiesSameAgenda } from '@/utils/employees';
import type { Appointment, Employee, TimeBlock } from '@/types';

export type GridItem = (
  | { kind: 'appointment'; appointment: Appointment }
  | { kind: 'block'; block: TimeBlock }
) & {
  startMin: number;
  endMin: number;
  /** Carril dentro de su grupo de solapados (0..lanes-1) y total de carriles. */
  lane: number;
  lanes: number;
};

export interface AgendaColumnData {
  /** id de la profesional o 'unassigned'. */
  key: string;
  /** null = columna "Sin asignar" (o columna única de un negocio sin equipo). */
  employee: Employee | null;
  items: GridItem[];
}

/**
 * Reparte en carriles los items que se solapan (grupo a grupo): dos citas a
 * la misma hora se pintan lado a lado en vez de una encima de otra.
 * Muta lane/lanes de los items recibidos (recién construidos por el caller).
 */
function assignLanes(items: GridItem[]): GridItem[] {
  let groupStart = 0;
  let groupEnd = -1; // fin (max endMin) del grupo de solapados en curso
  let laneEnds: number[] = [];

  const closeGroup = (upTo: number) => {
    const lanes = laneEnds.length || 1;
    for (let i = groupStart; i < upTo; i++) items[i].lanes = lanes;
  };

  items.forEach((item, i) => {
    if (item.startMin >= groupEnd) {
      closeGroup(i);
      groupStart = i;
      laneEnds = [];
    }
    let lane = laneEnds.findIndex((end) => end <= item.startMin);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.endMin);
    } else {
      laneEnds[lane] = item.endMin;
    }
    item.lane = lane;
    groupEnd = Math.max(groupEnd, item.endMin);
  });
  closeGroup(items.length);
  return items;
}

function appointmentItem(a: Appointment): GridItem {
  return {
    kind: 'appointment',
    appointment: a,
    startMin: timeToMinutes(a.time),
    endMin: timeToMinutes(a.time) + (a.duration || 60),
    lane: 0,
    lanes: 1,
  };
}

function blockItem(b: TimeBlock): GridItem {
  return { kind: 'block', block: b, startMin: timeToMinutes(b.start), endMin: timeToMinutes(b.end), lane: 0, lanes: 1 };
}

/**
 * Datos de la agenda de escritorio: una columna por profesional activa más una
 * de "Sin asignar" cuando hay citas sin profesional (o cuya profesional ya no
 * existe/está inactiva). Un negocio sin equipo tiene una única columna anónima.
 *
 * Reparto (difiere a propósito del filtro móvil, que enseña la agenda DE una
 * profesional): aquí cada cita aparece en UNA sola columna, la suya. Los
 * bloqueos de negocio entero (employeeId null) sí se pintan en TODAS las
 * columnas, porque bloquean el hueco de todas a la vez.
 */
export function useAgendaColumns(date: string) {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const blocks = useBlocksStore((s) => s.blocks);
  const employees = useEmployeesStore((s) => s.employees);
  const { getWorkingDay } = useWorkingHours();

  return useMemo(() => {
    const activeEmployees = employees.filter((e) => e.active);
    const hasTeam = activeEmployees.length > 0;
    const activeIds = new Set(activeEmployees.map((e) => e.id));

    const dayAppointments = appointments
      .filter((a) => a.date === date)
      .sort((a, b) => a.time.localeCompare(b.time));
    const visibleAppointments = dayAppointments.filter((a) => a.status !== 'cancelled');
    const cancelledAppointments = dayAppointments.filter((a) => a.status === 'cancelled');

    const workingDay = getWorkingDay(date);
    if (!workingDay) {
      return { isDayOpen: false as const, hasTeam, columns: [] as AgendaColumnData[], cancelledAppointments, startMin: 0, endMin: 0 };
    }

    const dayBlocks = blocksForDate(blocks, date);
    const businessBlocks = dayBlocks.filter((b) => !b.employeeId);

    /** Citas/bloqueos personales cuya profesional no está activa van a "Sin asignar". */
    const columnKeyFor = (employeeId: string | null | undefined) =>
      employeeId && activeIds.has(employeeId) ? employeeId : 'unassigned';

    const rawItemsFor = (key: string): GridItem[] => {
      const own = visibleAppointments.filter((a) => columnKeyFor(a.employeeId) === key).map(appointmentItem);
      // Personales de la columna + los de negocio entero (bloquean a todas).
      const ownBlocks = dayBlocks
        .filter((b) => (b.employeeId ? columnKeyFor(b.employeeId) === key : false))
        .concat(businessBlocks)
        .map(blockItem);
      return [...own, ...ownBlocks].sort((x, y) => x.startMin - y.startMin || x.endMin - y.endMin);
    };

    const unassignedItems = assignLanes(rawItemsFor('unassigned'));

    const columns: AgendaColumnData[] = hasTeam
      ? activeEmployees.map((e) => ({ key: e.id, employee: e, items: assignLanes(rawItemsFor(e.id)) }))
      : [{ key: 'unassigned', employee: null, items: unassignedItems }];

    // Con equipo, la columna "Sin asignar" solo aparece si tiene citas propias
    // (los bloqueos de negocio ya se ven en todas las columnas).
    if (hasTeam && unassignedItems.some((it) => it.kind === 'appointment')) {
      columns.push({ key: 'unassigned', employee: null, items: unassignedItems });
    }

    // Rango horario: el laboral, ampliado si algún item se sale (cita antigua
    // fuera de horario), redondeado a horas completas.
    let startMin = timeToMinutes(workingDay.start);
    let endMin = timeToMinutes(workingDay.end);
    for (const col of columns) {
      for (const it of col.items) {
        startMin = Math.min(startMin, it.startMin);
        endMin = Math.max(endMin, it.endMin);
      }
    }
    startMin = Math.floor(startMin / 60) * 60;
    endMin = Math.ceil(endMin / 60) * 60;

    return { isDayOpen: true as const, hasTeam, columns, cancelledAppointments, startMin, endMin };
  }, [appointments, blocks, employees, date, getWorkingDay]);
}

export interface AgendaWeekDay {
  date: string;
  /** false = sin horario laboral configurado (columna atenuada, sin crear). */
  isOpen: boolean;
  /** Horario laboral DE ESE DÍA en minutos (null si cerrado). La rejilla usa el
   * rango global de la semana; fuera de este rango se sombrea como no laborable. */
  workStartMin: number | null;
  workEndMin: number | null;
  items: GridItem[];
}

/**
 * Datos de la vista SEMANA de la rejilla: 7 columnas (lunes a domingo de la
 * semana de `anchorDate`). `employeeFilter` funciona como en el timeline móvil
 * (null = todo; un id = su agenda, incluyendo lo sin asignar que ocupa a
 * todas). A diferencia del feed móvil, con "Todas" aquí se pintan TAMBIÉN los
 * bloqueos personales: en una rejilla, ocultarlos parecería hueco libre.
 */
export function useAgendaWeek(anchorDate: string, employeeFilter: string | null) {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const blocks = useBlocksStore((s) => s.blocks);
  const { getWorkingDay } = useWorkingHours();

  return useMemo(() => {
    const weekStart = startOfWeek(anchorDate);
    const days: AgendaWeekDay[] = [];
    let startMin = Number.POSITIVE_INFINITY;
    let endMin = Number.NEGATIVE_INFINITY;

    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      const workingDay = getWorkingDay(date);

      const dayItems = [
        ...appointments
          .filter(
            (a) =>
              a.date === date &&
              a.status !== 'cancelled' &&
              (!employeeFilter || occupiesSameAgenda(a.employeeId, employeeFilter)),
          )
          .map(appointmentItem),
        ...blocksForDate(blocks, date)
          .filter((b) => !employeeFilter || occupiesSameAgenda(b.employeeId, employeeFilter))
          .map(blockItem),
      ].sort((x, y) => x.startMin - y.startMin || x.endMin - y.endMin);

      const workStartMin = workingDay ? timeToMinutes(workingDay.start) : null;
      const workEndMin = workingDay ? timeToMinutes(workingDay.end) : null;
      if (workStartMin !== null && workEndMin !== null) {
        startMin = Math.min(startMin, workStartMin);
        endMin = Math.max(endMin, workEndMin);
      }
      for (const it of dayItems) {
        startMin = Math.min(startMin, it.startMin);
        endMin = Math.max(endMin, it.endMin);
      }

      days.push({ date, isOpen: workingDay !== null, workStartMin, workEndMin, items: assignLanes(dayItems) });
    }

    // Semana sin ningún día abierto ni items: no hay rejilla que pintar.
    if (!Number.isFinite(startMin) || !Number.isFinite(endMin)) {
      return { isWeekOpen: false as const, weekStart, days, startMin: 0, endMin: 0 };
    }

    startMin = Math.floor(startMin / 60) * 60;
    endMin = Math.ceil(endMin / 60) * 60;
    return { isWeekOpen: true as const, weekStart, days, startMin, endMin };
  }, [appointments, blocks, anchorDate, employeeFilter, getWorkingDay]);
}
