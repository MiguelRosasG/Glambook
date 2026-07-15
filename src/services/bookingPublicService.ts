import { supabase } from '@/config/supabaseClient';

/**
 * Cliente de las Edge Functions PÚBLICAS de la reserva online (sin sesión:
 * van con la anon key). Los tipos reflejan lo que devuelven las funciones.
 */

export interface BookingInfo {
  businessName: string;
  currency: string;
  services: { id: string; name: string; duration: number; price: number }[];
  employees: { id: string; name: string }[];
  /** Mostrar el campo de notas en el formulario (regla del negocio). */
  showNotes: boolean;
}

export interface BookingDay {
  date: string;
  slots: string[];
}

export interface BookingRequest {
  slug: string;
  serviceId: string;
  /** id de profesional elegida, o null = cualquiera. */
  employeeId: string | null;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  /** Nota opcional del cliente (si el negocio la tiene activada). */
  note?: string;
}

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // FunctionsHttpError: el cuerpo de la respuesta trae el mensaje de la función.
    // (context solo es un Response en ese caso; en errores de red no lo es.)
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      const payload = await ctx.json().catch(() => null);
      if (payload?.error) throw new Error(payload.error);
    }
    throw new Error('No se pudo conectar. Inténtalo de nuevo.');
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export function fetchBookingInfo(slug: string): Promise<BookingInfo> {
  return invoke<BookingInfo>('booking-availability', { slug });
}

export function fetchBookingSlots(
  slug: string,
  serviceId: string,
  employeeId: string | null,
): Promise<{ days: BookingDay[] }> {
  const now = new Date();
  return invoke<{ days: BookingDay[] }>('booking-availability', {
    slug,
    serviceId,
    employeeId: employeeId ?? undefined,
    from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    nowTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  });
}

export function createBooking(
  request: BookingRequest,
): Promise<{ ok: boolean; businessName: string; manageToken: string }> {
  return invoke<{ ok: boolean; businessName: string; manageToken: string }>('booking-create', { ...request });
}

export interface ManagedAppointment {
  status: string;
  serviceName: string;
  date: string;
  time: string;
  businessName: string;
  canCancel: boolean;
  canReschedule: boolean;
  /** Horas antes de la cita hasta las que se puede cancelar/reagendar (0 = sin límite). */
  limitHours: number;
}

/** Datos de una cita a partir de su token de gestión (enlace del cliente). */
export function fetchManagedAppointment(token: string): Promise<ManagedAppointment> {
  return invoke<ManagedAppointment>('booking-manage', { token, action: 'get' });
}

export function cancelManagedAppointment(token: string): Promise<{ ok: boolean }> {
  return invoke<{ ok: boolean }>('booking-manage', { token, action: 'cancel' });
}

export function fetchManagedRescheduleSlots(token: string): Promise<{ days: BookingDay[] }> {
  const now = new Date();
  return invoke<{ days: BookingDay[] }>('booking-manage', {
    token,
    action: 'slots',
    from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    nowTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  });
}

export function rescheduleManagedAppointment(token: string, date: string, time: string): Promise<{ ok: boolean }> {
  return invoke<{ ok: boolean }>('booking-manage', { token, action: 'reschedule', date, time });
}
