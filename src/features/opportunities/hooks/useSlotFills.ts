import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { todayStr, parseDate, daysBetween } from '@/utils/dateUtils';

/** Umbral por defecto (semanas) para considerar que a un cliente "ya le toca". */
const DEFAULT_INTERVAL_WEEKS = 5;
/** Cuántos huecos liberados mostrar como mucho. */
const MAX_SLOTS = 8;

export interface SlotFillSuggestion {
  clientId: string;
  name: string;
  phone: string;
  color: string;
  /** Semanas desde su última visita. */
  weeksSince: number;
  /** El cliente suele venir ese día de la semana. */
  matchesWeekday: boolean;
}

export interface SlotFill {
  appointmentId: string;
  date: string;
  time: string;
  serviceName: string | null;
  suggestions: SlotFillSuggestion[];
}

interface ClientHistory {
  weekdayTally: number[];
  lastVisit: string | null;
  completedCount: number;
}

/**
 * "Cubre cancelaciones": para cada hueco que se ha liberado (cita futura
 * cancelada), sugiere a qué clientes ofrecérselo, priorizando a quienes suelen
 * venir ese día de la semana y ya les toca volver. La dueña solo revisa y envía
 * el WhatsApp. No manda nada automáticamente.
 */
export function useSlotFills(): SlotFill[] {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const clients = useClientsStore((s) => s.clients);
  const services = useServicesStore((s) => s.services);

  return useMemo(() => {
    const today = todayStr();

    // Historial por cliente + quién tiene ya una cita futura (no se le ofrece).
    const history = new Map<string, ClientHistory>();
    const hasFutureActive = new Set<string>();
    for (const a of appointments) {
      if (a.status === 'completed') {
        const h = history.get(a.clientId) ?? { weekdayTally: [0, 0, 0, 0, 0, 0, 0], lastVisit: null, completedCount: 0 };
        h.weekdayTally[parseDate(a.date).getDay()] += 1;
        if (!h.lastVisit || a.date > h.lastVisit) h.lastVisit = a.date;
        h.completedCount += 1;
        history.set(a.clientId, h);
      } else if ((a.status === 'confirmed' || a.status === 'pending') && a.date >= today) {
        hasFutureActive.add(a.clientId);
      }
    }

    const freed = appointments
      .filter((a) => a.status === 'cancelled' && a.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, MAX_SLOTS);

    const result: SlotFill[] = [];
    for (const slot of freed) {
      const weekday = parseDate(slot.date).getDay();

      const suggestions: SlotFillSuggestion[] = clients
        .map((c) => {
          const h = history.get(c.id);
          if (!h || h.completedCount === 0 || hasFutureActive.has(c.id)) return null;
          const days = h.lastVisit ? daysBetween(h.lastVisit, today) : 0;
          const thresholdDays = (c.repeatInterval ?? DEFAULT_INTERVAL_WEEKS) * 7;
          const overdueDays = days - thresholdDays;
          if (overdueDays <= 0) return null; // aún no le toca
          return {
            client: c,
            overdueDays,
            weeksSince: Math.floor(days / 7),
            matchesWeekday: h.weekdayTally[weekday] > 0,
            weekdayScore: h.weekdayTally[weekday],
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => b.weekdayScore - a.weekdayScore || b.overdueDays - a.overdueDays)
        .slice(0, 3)
        .map((x) => ({
          clientId: x.client.id,
          name: x.client.name,
          phone: x.client.phone,
          color: x.client.color,
          weeksSince: x.weeksSince,
          matchesWeekday: x.matchesWeekday,
        }));

      if (suggestions.length === 0) continue; // solo huecos con a quién ofrecer

      result.push({
        appointmentId: slot.id,
        date: slot.date,
        time: slot.time,
        serviceName: services.find((s) => s.id === slot.serviceId)?.name ?? null,
        suggestions,
      });
    }

    return result;
  }, [appointments, clients, services]);
}
