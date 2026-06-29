import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import type { Appointment, Client, Service, NotificationPrefs } from '@/types';
import { dateToStr } from '@/utils/dateUtils';

/** Una notificación ya resuelta lista para programar. */
interface PlannedNotif {
  id: number;
  title: string;
  body: string;
  at: Date;
}

/** Horizonte de programación: las notificaciones se planifican con antelación. */
const HORIZON_DAYS = 14;
const EVENING_HOUR = 20; // resumen de la tarde
const ACTIVE = (a: Appointment) => a.status === 'confirmed' || a.status === 'pending';

/** ¿La app corre en un dispositivo nativo y con permiso de notificaciones concedido? */
async function isGranted(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const p = await LocalNotifications.checkPermissions();
  return p.display === 'granted';
}

/**
 * Pide permiso de notificaciones (muestra el diálogo del sistema). Devuelve si
 * quedó concedido. Solo tiene sentido en la app del móvil.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const p = await LocalNotifications.checkPermissions();
  if (p.display === 'granted') return true;
  const r = await LocalNotifications.requestPermissions();
  return r.display === 'granted';
}

/** Calcula la lista de notificaciones a programar a partir de los datos actuales. */
export function buildPlannedNotifications(opts: {
  appointments: Appointment[];
  clients: Client[];
  services: Service[];
  prefs: NotificationPrefs;
}): PlannedNotif[] {
  const { appointments, clients, services, prefs } = opts;
  if (!prefs.enabled) return [];

  const out: PlannedNotif[] = [];
  const now = new Date();

  // Resumen de la tarde: cada día a las 20:00, sobre las citas del día siguiente.
  // Solo se programa si ese día siguiente tiene citas (nada de "no tienes citas").
  if (prefs.eveningSummary) {
    for (let d = 0; d < HORIZON_DAYS; d++) {
      const eve = new Date(now);
      eve.setDate(now.getDate() + d);
      eve.setHours(EVENING_HOUR, 0, 0, 0);
      if (eve.getTime() <= now.getTime()) continue;

      const nextDay = new Date(eve);
      nextDay.setDate(eve.getDate() + 1);
      const nextDayStr = dateToStr(nextDay);

      const dayAppts = appointments.filter((a) => a.date === nextDayStr && ACTIVE(a));
      if (dayAppts.length === 0) continue;

      const unreminded = dayAppts.filter((a) => !a.reminderSent).length;
      const body =
        `Mañana tienes ${dayAppts.length} cita${dayAppts.length !== 1 ? 's' : ''}` +
        (unreminded > 0 ? `, ${unreminded} sin recordar.` : '.');
      out.push({ id: 1000 + d, title: 'Glambook', body, at: eve });
    }
  }

  // Aviso 1h antes de cada cita activa dentro del horizonte.
  if (prefs.perAppointment) {
    const horizonEnd = new Date(now);
    horizonEnd.setDate(now.getDate() + HORIZON_DAYS);
    let i = 0;
    for (const a of appointments) {
      if (!ACTIVE(a)) continue;
      const start = new Date(`${a.date}T${a.time}:00`);
      const at = new Date(start.getTime() - 60 * 60 * 1000);
      if (at.getTime() <= now.getTime() || start.getTime() > horizonEnd.getTime()) continue;
      const client = clients.find((c) => c.id === a.clientId);
      const service = services.find((s) => s.id === a.serviceId);
      const who = client?.name ?? 'tu clienta';
      const what = service ? ` (${service.name})` : '';
      out.push({ id: 2000 + i++, title: 'Próxima cita', body: `En 1 hora: ${who}${what}`, at });
    }
  }

  return out;
}

/**
 * Reprograma todas las notificaciones gestionadas por la app: cancela las
 * pendientes y agenda las nuevas. No pide permiso (eso lo hace el interruptor
 * de Ajustes); si no hay permiso o no es nativo, simplemente no hace nada.
 */
export async function rescheduleNotifications(notifs: PlannedNotif[]): Promise<void> {
  if (!(await isGranted())) return;

  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length > 0) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }

  const future = notifs.filter((n) => n.at.getTime() > Date.now());
  if (future.length === 0) return;

  await LocalNotifications.schedule({
    notifications: future.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      schedule: { at: n.at },
    })),
  });
}
