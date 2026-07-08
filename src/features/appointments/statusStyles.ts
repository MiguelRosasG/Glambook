import type { Appointment } from '@/types';

type Status = Appointment['status'];

/**
 * Lenguaje visual del estado de una cita, compartido entre el timeline móvil
 * y la agenda de columnas de escritorio (mismos colores en ambas vistas).
 */
export const STATUS_BORDER: Record<Status, string> = {
  confirmed: 'border-l-green',
  pending: 'border-l-amber',
  completed: 'border-l-blue',
  cancelled: 'border-l-red',
  noshow: 'border-l-text-3',
  reschedule: 'border-l-purple',
};

export const STATUS_BADGE: Record<Status, string> = {
  confirmed: 'bg-green-dim text-green',
  pending: 'bg-amber-dim text-amber',
  completed: 'bg-blue-dim text-blue',
  cancelled: 'bg-red-dim text-red',
  noshow: 'bg-bg-4 text-text-3',
  reschedule: 'bg-purple-dim text-purple',
};

export const STATUS_LABEL: Record<Status, string> = {
  confirmed: 'Confirmada',
  pending: 'Pendiente',
  completed: 'Completada',
  cancelled: 'Cancelada',
  noshow: 'No show',
  reschedule: 'Reagendar',
};
