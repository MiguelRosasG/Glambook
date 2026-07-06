import type { TimeBlock } from '@/types';

/**
 * Utilidades de bloqueos recurrentes. Un bloqueo puede ser puntual
 * (recurrence null: solo su día) o recurrente (array de días de la semana:
 * se repite esos días desde su fecha en adelante). Estas funciones expanden los
 * recurrentes al vuelo para un día concreto, sin materializar filas por día.
 */

/** Etiquetas cortas por día de la semana en el orden de getDay(): 0=Dom..6=Sáb. */
const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
/** Orden de lectura natural (Lun primero) para componer la etiqueta. */
const READ_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** ¿Este bloqueo aplica en la fecha dada (YYYY-MM-DD)? */
export function blockAppliesOn(block: TimeBlock, dateStr: string): boolean {
  const rec = block.recurrence;
  if (!rec || rec.length === 0) return block.date === dateStr; // puntual
  if (dateStr < block.date) return false; // recurrente: aún no ha empezado
  const weekday = new Date(`${dateStr}T00:00:00`).getDay();
  return rec.includes(weekday);
}

/** Bloqueos (puntuales + recurrentes) que ocupan la fecha dada. */
export function blocksForDate(blocks: TimeBlock[], dateStr: string): TimeBlock[] {
  return blocks.filter((b) => blockAppliesOn(b, dateStr));
}

/** Texto legible de la repetición: "" (puntual), "Cada día" o "Lun, Mié, Vie". */
export function recurrenceLabel(rec: number[] | null | undefined): string {
  if (!rec || rec.length === 0) return '';
  if (rec.length === 7) return 'Cada día';
  return READ_ORDER.filter((d) => rec.includes(d))
    .map((d) => WEEKDAY_SHORT[d])
    .join(', ');
}
