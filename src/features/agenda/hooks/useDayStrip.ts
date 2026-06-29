import { useState, useCallback, useMemo, useRef } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { buildDateRange, todayStr } from '@/utils/dateUtils';

// El strip muestra solo unos pocos días pasados (referencia) y se extiende
// indefinidamente hacia el futuro. NO se extiende hacia atrás: así nunca
// puede "irse" a meses anteriores con un scroll mínimo.
const DAYS_BACK = 3;
const INITIAL_COUNT = DAYS_BACK + 45;
const EXTEND_COUNT = 14;
const SCROLL_THRESHOLD_PX = 150;

export type OccupancyLevel = 'empty' | 'low' | 'mid' | 'full';

export interface DayStripItem {
  date: string;
  isToday: boolean;
  occupancyPct: number;
  occupancyLevel: OccupancyLevel;
}

/**
 * Hook con la lógica del strip de días infinito de la Agenda.
 * Equivalente a _buildStripDays/_onStripScroll del index.html original,
 * pero expresado como estado de React en lugar de manipulación directa del DOM.
 *
 * El componente que use este hook debe llamar a onScroll() en el evento
 * onScroll de su contenedor scrollable.
 */
export function useDayStrip() {
  const [totalDays, setTotalDays] = useState(INITIAL_COUNT);
  const appointments = useAppointmentsStore((s) => s.appointments);
  const { isDateAllowed, totalOpenMinutes } = useWorkingHours();

  // startOffset es fijo: el strip arranca DAYS_BACK días antes de hoy
  // y solo crece hacia el futuro (totalDays).
  const dates = useMemo(() => buildDateRange(-DAYS_BACK, totalDays), [totalDays]);

  const items: DayStripItem[] = useMemo(() => {
    const today = todayStr();
    return dates.map((date) => {
      const totalMins = isDateAllowed(date) ? totalOpenMinutes(date) : 0;
      const bookedMins =
        totalMins > 0
          ? appointments
              .filter((a) => a.date === date && a.status !== 'cancelled' && a.status !== 'noshow')
              .reduce((sum, a) => sum + (a.duration || 60), 0)
          : 0;
      const pct = totalMins > 0 ? Math.min(Math.round((bookedMins / totalMins) * 100), 100) : 0;
      const level: OccupancyLevel = totalMins === 0 || pct === 0 ? 'empty' : pct < 40 ? 'low' : pct < 75 ? 'mid' : 'full';

      return { date, isToday: date === today, occupancyPct: pct, occupancyLevel: level };
    });
  }, [dates, appointments, isDateAllowed, totalOpenMinutes]);

  // Guard para evitar que el handler dispare múltiples veces antes de que React re-renderice
  const isExtending = useRef(false);

  /**
   * Debe llamarse desde el onScroll del contenedor. Solo extiende hacia el
   * futuro al acercarse al borde derecho; nunca hacia atrás.
   */
  const handleScroll = useCallback(
    (el: HTMLDivElement) => {
      if (isExtending.current) return;

      const nearEnd = el.scrollWidth - el.scrollLeft - el.clientWidth < SCROLL_THRESHOLD_PX;
      if (nearEnd) {
        isExtending.current = true;
        setTotalDays((d) => d + EXTEND_COUNT);
        setTimeout(() => { isExtending.current = false; }, 200);
      }
    },
    [],
  );

  return { items, handleScroll };
}
