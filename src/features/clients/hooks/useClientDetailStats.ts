import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { todayStr } from '@/utils/dateUtils';

/**
 * Hook con las estadísticas calculadas de la ficha de cliente: total de
 * citas, total gastado, próxima cita, y servicio favorito (el más repetido
 * en su historial). Estas son las mejoras de "ficha de clienta más rica"
 * de la lista de prioridades media.
 */
export function useClientDetailStats(clientId: string) {
  const allAppointments = useAppointmentsStore((s) => s.appointments);
  const getService = useServicesStore((s) => s.getService);

  return useMemo(() => {
    const appointments = allAppointments
      .filter((a) => a.clientId === clientId)
      .sort((a, b) => b.date.localeCompare(a.date));

    const today = todayStr();
    const completedOrFuture = appointments.filter((a) => a.status !== 'cancelled');

    const totalSpent = completedOrFuture.reduce((sum, a) => sum + (a.price || 0), 0);
    const totalCount = completedOrFuture.length;

    const futureAppointments = appointments
      .filter((a) => a.date >= today && a.status !== 'cancelled')
      .sort((a, b) => a.date.localeCompare(b.date));

    const pastAppointments = appointments.filter((a) => a.date < today || a.status === 'completed');

    // Servicio favorito: el que más veces aparece en el historial
    const serviceCounts = new Map<string, number>();
    completedOrFuture.forEach((a) => {
      serviceCounts.set(a.serviceId, (serviceCounts.get(a.serviceId) ?? 0) + 1);
    });
    let favoriteServiceId: string | null = null;
    let maxCount = 0;
    serviceCounts.forEach((count, serviceId) => {
      if (count > maxCount) {
        maxCount = count;
        favoriteServiceId = serviceId;
      }
    });
    const favoriteService = favoriteServiceId ? getService(favoriteServiceId) : undefined;

    return {
      totalSpent,
      totalCount,
      futureAppointments,
      pastAppointments,
      nextAppointment: futureAppointments[0] ?? null,
      favoriteServiceName: favoriteService?.name ?? null,
    };
  }, [allAppointments, clientId, getService]);
}
