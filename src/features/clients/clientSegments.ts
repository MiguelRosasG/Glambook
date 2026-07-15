/**
 * Segmentos automáticos de cliente. NO se guardan: se derivan de sus citas en
 * cada render, así que clasifican la cartera sola (para filtrar y para saber a
 * quién atender). Un cliente puede pertenecer a varios a la vez (p. ej. un VIP
 * que además está "en riesgo" porque se le ha pasado su intervalo).
 */

export type ClientSegment = 'vip' | 'recurrente' | 'nuevo' | 'riesgo' | 'inactivo' | 'noshow';

export interface SegmentMeta {
  key: ClientSegment;
  label: string;
  /** Clase del chip: fondo tenue (-dim) + texto del color del segmento. */
  chipClass: string;
  /** Texto de ayuda (tooltip) que explica el criterio. */
  hint: string;
}

/** Orden de prioridad para mostrar los chips (VIP primero, No-show último). */
export const SEGMENT_ORDER: ClientSegment[] = ['vip', 'recurrente', 'nuevo', 'riesgo', 'inactivo', 'noshow'];

export const SEGMENT_META: Record<ClientSegment, SegmentMeta> = {
  vip: { key: 'vip', label: 'VIP', chipClass: 'bg-gold-dim text-gold', hint: 'Entre quienes más gastan' },
  recurrente: { key: 'recurrente', label: 'Recurrente', chipClass: 'bg-green-dim text-green', hint: '3 o más visitas' },
  nuevo: { key: 'nuevo', label: 'Nuevo', chipClass: 'bg-blue-dim text-blue', hint: 'Con 1 visita o ninguna todavía' },
  riesgo: { key: 'riesgo', label: 'En riesgo', chipClass: 'bg-amber-dim text-amber', hint: 'Se le ha pasado su intervalo y no ha vuelto' },
  inactivo: { key: 'inactivo', label: 'Inactivo', chipClass: 'bg-bg-3 text-text-3', hint: 'Más de 4 meses sin venir' },
  noshow: { key: 'noshow', label: 'No-show', chipClass: 'bg-rose-dim text-rose', hint: 'Ha faltado alguna vez sin avisar' },
};

/** Umbral (días) para marcar a un cliente como "inactivo": 4 meses. */
export const INACTIVE_DAYS = 120;
/** Intervalo por defecto (semanas) si no se conoce el del cliente, para "en riesgo". */
export const DEFAULT_INTERVAL_WEEKS = 5;

export interface SegmentInput {
  /** Nº de visitas completadas. */
  completedCount: number;
  /** Días desde la última visita completada, o null si nunca ha venido. */
  daysSinceLast: number | null;
  /** Lleva más de su intervalo habitual sin volver y no tiene cita futura. */
  overdue: boolean;
  /** Ha faltado sin avisar alguna vez. */
  hasNoShow: boolean;
  /** Está entre quienes más gastan del negocio. */
  isVip: boolean;
}

/** Deriva los segmentos de un cliente a partir de sus métricas. */
export function computeSegments(i: SegmentInput): ClientSegment[] {
  const out: ClientSegment[] = [];
  if (i.isVip) out.push('vip');
  if (i.completedCount >= 3) out.push('recurrente');
  if (i.completedCount <= 1) out.push('nuevo');
  // Ciclo de vida (excluyentes entre sí): "inactivo" manda sobre "en riesgo".
  if (i.daysSinceLast != null) {
    if (i.daysSinceLast > INACTIVE_DAYS) out.push('inactivo');
    else if (i.overdue) out.push('riesgo');
  }
  if (i.hasNoShow) out.push('noshow');
  return out.sort((a, b) => SEGMENT_ORDER.indexOf(a) - SEGMENT_ORDER.indexOf(b));
}
