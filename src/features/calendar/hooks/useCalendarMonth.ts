import { useState, useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useConfigStore } from '@/store/useConfigStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { todayStr } from '@/utils/dateUtils';
import type { AppointmentStatus } from '@/types';

export interface CalendarCell {
  date: string | null; // null = celda vacía de relleno
  dayNum: number | null;
  isToday: boolean;
  isSelected: boolean;
  isClosed: boolean; // día cerrado según los horarios laborales
  dotColors: string[]; // hasta 3 colores de las citas de ese día
}

const MONTH_NAMES_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DAY_HEADERS_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const STATUS_COLOR: Record<AppointmentStatus, string> = {
  confirmed: '#5a9478',
  pending: '#c4853a',
  cancelled: '#c9485a',
  completed: '#5a7eb8',
  noshow: '#a09890',
  reschedule: '#7c6bb0',
};

/**
 * Hook con la lógica del grid mensual del Calendario: navegación de mes,
 * celdas con hasta 3 puntos de color por cita, día de hoy y seleccionado
 * resaltados. Migración directa de renderCalendarMonth() de la PWA original.
 */
export function useCalendarMonth() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const appointments = useAppointmentsStore((s) => s.appointments);
  const workingHours = useConfigStore((s) => s.config.workingHours);
  const { isDateAllowed } = useWorkingHours();

  const { cells, monthLabel } = useMemo(() => {
    const today = todayStr();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDow = (firstDay.getDay() + 6) % 7; // lunes = 0
    const totalDays = lastDay.getDate();

    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const apptsByDay = new Map<number, string[]>();
    appointments.forEach((a) => {
      if (!a.date.startsWith(monthPrefix)) return;
      const d = parseInt(a.date.split('-')[2], 10);
      const colors = apptsByDay.get(d) ?? [];
      colors.push(STATUS_COLOR[a.status] ?? '#5a9478');
      apptsByDay.set(d, colors);
    });

    // Siempre 6 filas (42 celdas) para que el grid no cambie de alto entre meses.
    const totalCells = 42;
    const builtCells: CalendarCell[] = [];

    for (let i = 0; i < totalCells; i++) {
      const dayN = i - startDow + 1;
      if (dayN < 1 || dayN > totalDays) {
        builtCells.push({ date: null, dayNum: null, isToday: false, isSelected: false, isClosed: false, dotColors: [] });
        continue;
      }
      const dateS = `${monthPrefix}-${String(dayN).padStart(2, '0')}`;
      builtCells.push({
        date: dateS,
        dayNum: dayN,
        isToday: dateS === today,
        isSelected: dateS === selectedDate,
        isClosed: !isDateAllowed(dateS),
        dotColors: (apptsByDay.get(dayN) ?? []).slice(0, 3),
      });
    }

    return { cells: builtCells, monthLabel: `${MONTH_NAMES_ES[month]} ${year}` };
    // isDateAllowed se recrea en cada render; dependemos de workingHours (estable) en su lugar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, month, year, selectedDate, workingHours]);

  function goPrevMonth() {
    setSelectedDate(null);
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    setSelectedDate(null);
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  return {
    cells,
    monthLabel,
    dayHeaders: DAY_HEADERS_ES,
    selectedDate,
    setSelectedDate,
    goPrevMonth,
    goNextMonth,
  };
}
