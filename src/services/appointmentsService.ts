import type {
  Appointment,
  AppointmentRow,
  NewAppointmentInput,
  UpdateAppointmentInput,
  AppointmentHistoryEntry,
} from '@/types';
import { STATUSES_REQUIRING_REASON } from '@/types';
import { sbUpsert, sbDelete, sbSelectAll } from './supabaseRest';
import { enqueueOperation } from './syncQueueService';
import { todayStr } from '@/utils/dateUtils';
import { occupiesSameAgenda } from '@/utils/employees';

/**
 * Servicio de Citas. Mismo patrón que clientsService.ts, con la lógica
 * adicional de registrar el historial de cambios de estado (ver
 * appendHistoryIfStatusChanged), que antes vivía mezclada dentro de la
 * función saveAppt() del index.html monolítico.
 */

function rowToAppointment(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    clientId: row.client_id,
    serviceId: row.service_id,
    employeeId: row.employee_id ?? null,
    date: row.date,
    time: row.time,
    status: row.status || 'confirmed',
    price: row.price || 0,
    duration: row.duration || 60,
    notes: row.notes || '',
    tags: row.tags || [],
    history: row.history || [],
    reminderSent: row.reminder_sent || false,
    manageToken: row.manage_token ?? null,
    createdAt: row.created_at || Date.now(),
  };
}

function appointmentToRow(a: Appointment): AppointmentRow {
  return {
    id: a.id,
    client_id: a.clientId,
    service_id: a.serviceId,
    employee_id: a.employeeId ?? null,
    date: a.date,
    time: a.time,
    status: a.status || 'confirmed',
    price: a.price || 0,
    duration: a.duration || 60,
    notes: a.notes || '',
    tags: a.tags || [],
    history: a.history || [],
    reminder_sent: a.reminderSent || false,
    manage_token: a.manageToken ?? null,
    created_at: a.createdAt,
  };
}

export async function fetchAppointments(): Promise<Appointment[]> {
  const rows = await sbSelectAll<AppointmentRow>('appointments');
  return rows.map(rowToAppointment);
}

/** Una cita solo es sincronizable si tiene los campos NOT NULL de Supabase. */
function isAppointmentSyncable(a: Appointment): boolean {
  return Boolean(a.clientId && a.date && a.time);
}

export async function pushAppointment(appointment: Appointment): Promise<void> {
  // Cortafuegos: nunca encolar/enviar una cita con campos obligatorios vacíos.
  // Evita envenenar la cola offline con un upsert que Supabase rechazará siempre.
  if (!isAppointmentSyncable(appointment)) {
    console.warn('[appointmentsService] Cita con campos obligatorios vacíos, no se sincroniza:', appointment);
    return;
  }
  const row = appointmentToRow(appointment);
  if (!navigator.onLine) {
    enqueueOperation({ type: 'upsert', table: 'appointments', row });
    return;
  }
  try {
    await sbUpsert('appointments', row);
  } catch (e) {
    enqueueOperation({ type: 'upsert', table: 'appointments', row });
    throw e;
  }
}

export async function deleteAppointmentRemote(id: string): Promise<void> {
  if (!navigator.onLine) {
    enqueueOperation({ type: 'delete', table: 'appointments', id });
    return;
  }
  try {
    await sbDelete('appointments', id);
  } catch (e) {
    enqueueOperation({ type: 'delete', table: 'appointments', id });
    throw e;
  }
}

export function buildNewAppointment(input: NewAppointmentInput): Appointment {
  return {
    ...input,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    history: input.history ?? [],
  };
}

/**
 * Si el nuevo estado difiere del actual, añade una entrada al historial.
 * `reason` solo se usa si el nuevo estado es uno de los que requieren motivo
 * (cancelled, reschedule, noshow); para el resto se ignora.
 */
export function appendHistoryIfStatusChanged(
  existing: Appointment,
  newStatus: Appointment['status'],
  reason: string,
): AppointmentHistoryEntry[] {
  if (existing.status === newStatus) return existing.history;

  const entry: AppointmentHistoryEntry = {
    status: newStatus,
    reason: STATUSES_REQUIRING_REASON.includes(newStatus) ? reason.trim() : '',
    date: todayStr(),
    time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
  };
  return [...existing.history, entry];
}

export function applyAppointmentUpdate(existing: Appointment, update: UpdateAppointmentInput): Appointment {
  // Solo se sobrescriben los campos REALMENTE proporcionados. Si el llamante
  // construye el patch con claves a `undefined` (p.ej. una actualización solo
  // de estado), no deben pisar los valores existentes (date, time, clientId...),
  // o la cita quedaría corrupta y rompería el sync (date NOT NULL en Supabase).
  const defined = Object.fromEntries(
    Object.entries(update).filter(([, value]) => value !== undefined),
  ) as Partial<Appointment>;
  return { ...existing, ...defined };
}

/**
 * Comprueba si crear/mover una cita a esta fecha+hora chocaría con otra cita
 * ya existente (excluyendo canceladas/noshow y la propia cita si se está editando).
 * Solo compiten las citas que comparten agenda: misma profesional, o cualquiera
 * de las dos sin asignar (ver occupiesSameAgenda).
 */
export function findConflictingAppointment(
  appointments: Appointment[],
  date: string,
  time: string,
  excludeId?: string,
  employeeId?: string | null,
): Appointment | undefined {
  return appointments.find(
    (a) =>
      a.date === date &&
      a.time === time &&
      a.status !== 'cancelled' &&
      a.status !== 'noshow' &&
      a.id !== excludeId &&
      occupiesSameAgenda(a.employeeId, employeeId),
  );
}
