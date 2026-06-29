import { useEffect } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useConfigStore } from '@/store/useConfigStore';
import { buildPlannedNotifications, rescheduleNotifications } from '@/services/notificationsService';

/**
 * Mantiene las notificaciones locales al día: cada vez que cambian las citas o
 * las preferencias, recalcula y reprograma. En web o sin permiso no hace nada
 * (el servicio se autocensura). Se monta una vez en App.
 */
export function useNotificationScheduler() {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const clients = useClientsStore((s) => s.clients);
  const services = useServicesStore((s) => s.services);
  const prefs = useConfigStore((s) => s.config.notifications);

  useEffect(() => {
    const notifs = buildPlannedNotifications({ appointments, clients, services, prefs });
    void rescheduleNotifications(notifs);
  }, [appointments, clients, services, prefs]);
}
