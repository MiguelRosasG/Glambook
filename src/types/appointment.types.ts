/**
 * Tipos relacionados con la entidad Cita.
 */

export type AppointmentStatus =
  | 'confirmed'
  | 'pending'
  | 'completed'
  | 'cancelled'
  | 'noshow'
  | 'reschedule';

/**
 * Una entrada del historial de cambios de estado de una cita.
 * Se añade una nueva cada vez que el estado cambia (ver appointmentsService).
 */
export interface AppointmentHistoryEntry {
  status: AppointmentStatus;
  reason: string;
  /** Fecha en que se hizo el cambio, formato YYYY-MM-DD */
  date: string;
  /** Hora en que se hizo el cambio, formato HH:MM */
  time: string;
}

export interface Appointment {
  id: string;
  clientId: string;
  serviceId: string;
  /**
   * Profesional asignada (id de Employee). null = sin asignar; semánticamente
   * ocupa a TODO el negocio (bloquea el hueco para todas las profesionales),
   * así un negocio sin equipo conserva el comportamiento de siempre.
   */
  employeeId: string | null;
  /** Fecha de la cita, formato YYYY-MM-DD */
  date: string;
  /** Hora de la cita, formato HH:MM */
  time: string;
  status: AppointmentStatus;
  /** Precio copiado del servicio en el momento de crear la cita (puede diferir si el servicio cambia después) */
  price: number;
  /** Duración copiada del servicio en el momento de crear la cita, en minutos */
  duration: number;
  notes: string;
  tags: string[];
  history: AppointmentHistoryEntry[];
  reminderSent: boolean;
  /** Token del enlace de auto-gestión del cliente (solo reservas online). null
   * en las citas creadas a mano. La app lo conserva; no lo genera. */
  manageToken?: string | null;
  createdAt: number;
}

export type NewAppointmentInput = Omit<Appointment, 'id' | 'createdAt' | 'history'> & {
  history?: AppointmentHistoryEntry[];
};
export type UpdateAppointmentInput = Partial<NewAppointmentInput> & { id: string };

/**
 * Fila tal cual se almacena en Supabase (snake_case).
 */
export interface AppointmentRow {
  id: string;
  client_id: string;
  service_id: string;
  employee_id: string | null;
  date: string;
  time: string;
  status: AppointmentStatus;
  price: number;
  duration: number;
  notes: string;
  tags: string[];
  history: AppointmentHistoryEntry[];
  reminder_sent: boolean;
  manage_token?: string | null;
  created_at: number;
}

/** Mapa de motivos rápidos sugeridos según el estado elegido. */
export const STATUS_REASON_CHIPS: Record<string, string[]> = {
  cancelled: ['Canceló ella', 'Cancelé yo', 'Emergencia', 'Enfermedad', 'Trabajo', 'Vacaciones', 'Sin avisar'],
  reschedule: ['Pidió cambio', 'No le viene bien', 'Conflicto de horario', 'Yo tuve que cambiar'],
  noshow: ['No avisó', 'No contestó', 'Se olvidó', 'Problema familiar'],
};

/** Estados que requieren pedir un motivo al seleccionarlos. */
export const STATUSES_REQUIRING_REASON: AppointmentStatus[] = ['cancelled', 'reschedule', 'noshow'];
