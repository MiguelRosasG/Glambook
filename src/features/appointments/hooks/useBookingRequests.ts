import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { todayStr } from '@/utils/dateUtils';
import type { Appointment } from '@/types';

/** Marca que pone la Edge Function de reserva online en las citas que crea. */
export const ONLINE_BOOKING_NOTE = 'Reserva online';

/** ¿Esta cita llegó por el enlace de reserva online (vs. creada a mano)?
 * Prefijo (no igualdad) porque la nota puede llevar el texto del cliente detrás:
 * "Reserva online · <nota>". */
export function isOnlineRequest(a: Appointment): boolean {
  return a.notes.startsWith(ONLINE_BOOKING_NOTE);
}

/**
 * Solicitudes pendientes de confirmar: citas en estado `pending` de hoy en
 * adelante. Las de la reserva online entran así (la dueña confirma o rechaza);
 * también incluye las pendientes creadas a mano. Ordenadas por fecha y hora.
 * Lo usan la tarjeta de Inicio y el badge de la pestaña Agenda.
 */
export function useBookingRequests(): Appointment[] {
  const appointments = useAppointmentsStore((s) => s.appointments);
  return useMemo(() => {
    const today = todayStr();
    return appointments
      .filter((a) => a.status === 'pending' && a.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [appointments]);
}
