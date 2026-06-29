import { useConfigStore } from '@/store/useConfigStore';
import type { DayKey, WorkingHoursDay } from '@/types';
import { parseDate, timeToMinutes } from '@/utils/dateUtils';

const JS_DAY_TO_KEY: DayKey[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Hook con la lógica de horarios laborales, reutilizado por el formulario
 * de citas, el timeline de la agenda y el strip de días.
 * Equivalente a getWorkingRange()/isDateAllowed() del index.html original.
 */
export function useWorkingHours() {
  const workingHours = useConfigStore((s) => s.config.workingHours);

  function dayKeyFor(dateStr: string): DayKey {
    return JS_DAY_TO_KEY[parseDate(dateStr).getDay()];
  }

  function getWorkingDay(dateStr: string): WorkingHoursDay | null {
    const key = dayKeyFor(dateStr);
    const day = workingHours[key];
    return day?.open ? day : null;
  }

  function isDateAllowed(dateStr: string): boolean {
    return getWorkingDay(dateStr) !== null;
  }

  /** Genera los slots de hora disponibles para una fecha, en intervalos de 15 minutos. */
  function getAvailableTimeSlots(dateStr: string): string[] {
    const day = getWorkingDay(dateStr);
    if (!day) return [];

    const startTotal = timeToMinutes(day.start);
    const endTotal = timeToMinutes(day.end);
    const slots: string[] = [];
    for (let t = startTotal; t <= endTotal; t += 15) {
      const hh = String(Math.floor(t / 60)).padStart(2, '0');
      const mm = String(t % 60).padStart(2, '0');
      slots.push(`${hh}:${mm}`);
    }
    return slots;
  }

  /** Minutos totales de apertura de un día (para calcular % de ocupación en el strip). */
  function totalOpenMinutes(dateStr: string): number {
    const day = getWorkingDay(dateStr);
    if (!day) return 0;
    return timeToMinutes(day.end) - timeToMinutes(day.start);
  }

  return { isDateAllowed, getWorkingDay, getAvailableTimeSlots, totalOpenMinutes, dayKeyFor };
}
