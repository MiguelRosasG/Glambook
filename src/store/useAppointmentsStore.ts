import { create } from 'zustand';
import type { Appointment, NewAppointmentInput, AppointmentStatus } from '@/types';
import {
  buildNewAppointment,
  applyAppointmentUpdate,
  appendHistoryIfStatusChanged,
  findConflictingAppointment,
  pushAppointment,
  deleteAppointmentRemote,
} from '@/services/appointmentsService';
import { persistDB } from './persistDB';

interface CreateAppointmentResult {
  appointment: Appointment | null;
  conflict: Appointment | null;
}

interface UpdateAppointmentParams {
  id: string;
  clientId?: string;
  serviceId?: string;
  /** null = quitar la asignación (sin asignar). undefined = no tocar. */
  employeeId?: string | null;
  date?: string;
  time?: string;
  status?: AppointmentStatus;
  price?: number;
  duration?: number;
  notes?: string;
  tags?: string[];
  /** Motivo introducido por el usuario, solo se usa si el estado cambia a uno que lo requiere. */
  statusChangeReason?: string;
}

interface AppointmentsState {
  appointments: Appointment[];
  setAppointments: (appointments: Appointment[]) => void;
  getAppointment: (id: string) => Appointment | undefined;
  /**
   * ⚠️ NUNCA llamar dentro de un selector de useAppointmentsStore((s) => ...).
   * Crea un array nuevo en cada llamada, lo que rompe la comparación por
   * referencia de Zustand y provoca un bucle infinito de renders
   * ("Maximum update depth exceeded"). Solo es seguro llamarla dentro de un
   * event handler (onClick, etc) o pasarla a Data fuera de un selector.
   * Para usar esto de forma reactiva en un componente, lee `appointments`
   * con el selector y filtra/ordena dentro de un useMemo en el propio hook.
   */
  appointmentsByDate: (date: string) => Appointment[];
  /** ⚠️ Mismo aviso que appointmentsByDate — ver comentario arriba. */
  clientAppointments: (clientId: string) => Appointment[];
  /** Devuelve {conflict} sin crear nada si ya hay una cita en esa fecha+hora. */
  createAppointment: (input: NewAppointmentInput) => CreateAppointmentResult;
  /** Actualiza una cita, registrando automáticamente el historial si el estado cambia. */
  updateAppointment: (params: UpdateAppointmentParams) => { conflict: Appointment | null };
  /** Marca si ya se envió el recordatorio de WhatsApp de una cita (sin tocar historial ni conflictos). */
  markReminderSent: (id: string, sent: boolean) => void;
  removeAppointment: (id: string) => void;
}

export const useAppointmentsStore = create<AppointmentsState>((set, get) => ({
  appointments: [],

  setAppointments: (appointments) => {
    set({ appointments });
    persistDB({ appointments });
  },

  getAppointment: (id) => get().appointments.find((a) => a.id === id),

  appointmentsByDate: (date) =>
    get()
      .appointments.filter((a) => a.date === date)
      .sort((a, b) => a.time.localeCompare(b.time)),

  clientAppointments: (clientId) =>
    get()
      .appointments.filter((a) => a.clientId === clientId)
      .sort((a, b) => b.date.localeCompare(a.date)),

  createAppointment: (input) => {
    const conflict = findConflictingAppointment(get().appointments, input.date, input.time, undefined, input.employeeId);
    if (conflict) return { appointment: null, conflict };

    const appointment = buildNewAppointment(input);
    const appointments = [...get().appointments, appointment];
    set({ appointments });
    persistDB({ appointments });
    void pushAppointment(appointment);
    return { appointment, conflict: null };
  },

  updateAppointment: (params) => {
    const existing = get().getAppointment(params.id);
    if (!existing) {
      console.warn('[useAppointmentsStore] updateAppointment: cita no encontrada', params.id);
      return { conflict: null };
    }

    // Si cambia fecha, hora o profesional, comprobar conflicto (excluyendo la propia cita)
    const newDate = params.date ?? existing.date;
    const newTime = params.time ?? existing.time;
    const newEmployeeId = params.employeeId !== undefined ? params.employeeId : existing.employeeId;
    if (newDate !== existing.date || newTime !== existing.time || newEmployeeId !== existing.employeeId) {
      const conflict = findConflictingAppointment(get().appointments, newDate, newTime, existing.id, newEmployeeId);
      if (conflict) return { conflict };
    }

    const newStatus = params.status ?? existing.status;
    const history = appendHistoryIfStatusChanged(existing, newStatus, params.statusChangeReason ?? '');

    const updated = applyAppointmentUpdate(existing, {
      id: existing.id,
      clientId: params.clientId,
      serviceId: params.serviceId,
      employeeId: params.employeeId,
      date: params.date,
      time: params.time,
      status: params.status,
      price: params.price,
      duration: params.duration,
      notes: params.notes,
      tags: params.tags,
    });
    updated.history = history;

    const appointments = get().appointments.map((a) => (a.id === updated.id ? updated : a));
    set({ appointments });
    persistDB({ appointments });
    void pushAppointment(updated);
    return { conflict: null };
  },

  markReminderSent: (id, sent) => {
    const existing = get().getAppointment(id);
    if (!existing || existing.reminderSent === sent) return;
    const updated = { ...existing, reminderSent: sent };
    const appointments = get().appointments.map((a) => (a.id === id ? updated : a));
    set({ appointments });
    persistDB({ appointments });
    void pushAppointment(updated);
  },

  removeAppointment: (id) => {
    const appointments = get().appointments.filter((a) => a.id !== id);
    set({ appointments });
    persistDB({ appointments });
    void deleteAppointmentRemote(id);
  },
}));
