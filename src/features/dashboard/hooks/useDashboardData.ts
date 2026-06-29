import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { todayStr, daysFromNow, dateToStr, birthdayLabelWithinDays, daysBetween } from '@/utils/dateUtils';
import type { Appointment } from '@/types';

/** Umbral por defecto (semanas) para marcar a una clienta sin intervalo conocido como "por recuperar". */
const WIN_BACK_DEFAULT_WEEKS = 5;

/** Una clienta que cumple años dentro de la ventana de la semana. */
export interface BirthdayEntry {
  clientId: string;
  name: string;
  phone: string;
  color: string;
  /** Etiqueta legible: 'hoy', 'mañana', 'el jueves'... */
  when: string;
}

/** Una clienta que lleva más tiempo del habitual sin volver (candidata a win-back). */
export interface ClientToRecover {
  clientId: string;
  name: string;
  phone: string;
  color: string;
  /** Fecha de su última visita completada, YYYY-MM-DD */
  lastVisit: string;
  /** Semanas enteras transcurridas desde la última visita */
  weeksSince: number;
  /** Intervalo habitual de la clienta (semanas), o null si no se conoce */
  interval: number | null;
}

export interface DashboardData {
  greeting: string;
  greetingEmoji: string;
  todayAppointments: Appointment[];
  todayCount: number;
  /** Citas de hoy que cuentan para el dinero (confirmadas + pendientes + completadas). */
  todayActiveCount: number;
  /** Ingresos previstos de hoy (suma del precio de esas citas activas). */
  todayRevenue: number;
  /** Cuántas de hoy están aún sin confirmar (estado pendiente). */
  todayPendingCount: number;
  weekCount: number;
  monthRevenue: number;
  nextAppointment: Appointment | null;
  toReschedule: Appointment[];
  tomorrowAppointments: Appointment[];
  birthdaysThisWeek: BirthdayEntry[];
  toRecover: ClientToRecover[];
}

/** Saludo + emoji según la franja horaria (madrugada/mañana/tarde/noche). */
function getGreeting(): { text: string; emoji: string } {
  const hour = new Date().getHours();
  if (hour < 6) return { text: 'Buenas noches', emoji: '🌙' };
  if (hour < 13) return { text: 'Buenos días', emoji: '☀️' };
  if (hour < 20) return { text: 'Buenas tardes', emoji: '🌤️' };
  return { text: 'Buenas noches', emoji: '🌙' };
}

/**
 * Hook que agrega todos los datos que necesita el Dashboard.
 * Centraliza aquí lo que en la PWA original eran ~80 líneas sueltas
 * dentro de renderDashboard().
 */
export function useDashboardData(): DashboardData {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const clients = useClientsStore((s) => s.clients);

  return useMemo(() => {
    const today = todayStr();
    const tomorrow = dateToStr(daysFromNow(1));
    const weekFromNow = dateToStr(daysFromNow(7));

    const todayAppointments = appointments
      .filter((a) => a.date === today && a.status !== 'cancelled')
      .sort((a, b) => a.time.localeCompare(b.time));

    // Citas de hoy que cuentan para el dinero: las que sí ocurren o ya ocurrieron.
    const todayActive = appointments.filter(
      (a) => a.date === today && (a.status === 'confirmed' || a.status === 'pending' || a.status === 'completed'),
    );
    const todayRevenue = todayActive.reduce((sum, a) => sum + (a.price || 0), 0);
    const todayPendingCount = todayActive.filter((a) => a.status === 'pending').length;

    const weekCount = appointments.filter(
      (a) => a.date >= today && a.date <= weekFromNow && a.status !== 'cancelled',
    ).length;

    const thisMonthPrefix = today.slice(0, 7); // YYYY-MM
    const monthRevenue = appointments
      .filter((a) => a.date?.startsWith(thisMonthPrefix) && a.status === 'completed')
      .reduce((sum, a) => sum + (a.price || 0), 0);

    // Próxima cita real: la confirmada/pendiente más cercana de hoy (desde
    // ahora en adelante) o de cualquier día futuro. No incluye las ya pasadas.
    const nowTime = new Date().toTimeString().slice(0, 5); // HH:MM
    const nextAppointment =
      appointments
        .filter((a) => {
          if (a.status !== 'confirmed' && a.status !== 'pending') return false;
          if (a.date > today) return true;
          return a.date === today && a.time >= nowTime;
        })
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] ?? null;

    const toReschedule = appointments
      .filter((a) => a.status === 'reschedule')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const tomorrowAppointments = appointments
      .filter((a) => a.date === tomorrow && a.status !== 'cancelled')
      .sort((a, b) => a.time.localeCompare(b.time));

    const birthdaysThisWeek = clients
      .map((c) => ({ clientId: c.id, name: c.name, phone: c.phone, color: c.color, when: birthdayLabelWithinDays(c.birthday) }))
      .filter((b): b is BirthdayEntry => b.when !== null)
      .sort((a, b) => {
        const order: Record<string, number> = { hoy: 0, mañana: 1 };
        return (order[a.when] ?? 2) - (order[b.when] ?? 2);
      });

    // Clientas por recuperar: con al menos una visita completada, sin cita
    // futura activa, y que llevan más sin volver que su intervalo habitual
    // (o que el umbral por defecto si no se conoce su intervalo).
    const lastCompleted = new Map<string, string>();
    const hasFutureActive = new Set<string>();
    for (const a of appointments) {
      if (a.status === 'completed') {
        const prev = lastCompleted.get(a.clientId);
        if (!prev || a.date > prev) lastCompleted.set(a.clientId, a.date);
      } else if ((a.status === 'confirmed' || a.status === 'pending') && a.date >= today) {
        hasFutureActive.add(a.clientId);
      }
    }

    const toRecover: ClientToRecover[] = clients
      .filter((c) => lastCompleted.has(c.id) && !hasFutureActive.has(c.id))
      .map((c) => {
        const lastVisit = lastCompleted.get(c.id)!;
        const days = daysBetween(lastVisit, today);
        const thresholdDays = (c.repeatInterval ?? WIN_BACK_DEFAULT_WEEKS) * 7;
        return { client: c, lastVisit, days, overdueDays: days - thresholdDays };
      })
      .filter((r) => r.overdueDays > 0)
      .sort((a, b) => b.overdueDays - a.overdueDays)
      .map((r) => ({
        clientId: r.client.id,
        name: r.client.name,
        phone: r.client.phone,
        color: r.client.color,
        lastVisit: r.lastVisit,
        weeksSince: Math.floor(r.days / 7),
        interval: r.client.repeatInterval,
      }));

    const greeting = getGreeting();

    return {
      greeting: greeting.text,
      greetingEmoji: greeting.emoji,
      todayAppointments,
      todayCount: todayAppointments.length,
      todayActiveCount: todayActive.length,
      todayRevenue,
      todayPendingCount,
      weekCount,
      monthRevenue,
      nextAppointment,
      toReschedule,
      tomorrowAppointments,
      birthdaysThisWeek,
      toRecover,
    };
  }, [appointments, clients]);
}
