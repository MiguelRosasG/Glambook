import { daysBetween } from '@/utils/dateUtils';
import { computeSegments, DEFAULT_INTERVAL_WEEKS, type ClientSegment } from './clientSegments';
import type { Appointment, Client } from '@/types';

/** Métricas agregadas de un cliente a partir de todas sus citas. */
export interface ClientStat {
  appointmentCount: number;
  completedCount: number;
  totalSpent: number;
  lastVisitDate: string | null;
  hasNoShow: boolean;
  hasFutureActive: boolean;
}

export interface ClientStatsIndex {
  statsById: Map<string, ClientStat>;
  /** Gasto a partir del cual un cliente se considera VIP (top 20%). */
  vipThreshold: number;
}

function emptyStat(): ClientStat {
  return { appointmentCount: 0, completedCount: 0, totalSpent: 0, lastVisitDate: null, hasNoShow: false, hasFutureActive: false };
}

/**
 * Recorre las citas UNA vez y agrega las métricas de cada cliente, además del
 * umbral VIP del negocio. Compartido por el listado y la ficha para que los
 * segmentos sean idénticos en los dos sitios.
 */
export function buildClientStats(clients: Client[], appointments: Appointment[], today: string): ClientStatsIndex {
  const statsById = new Map<string, ClientStat>();
  for (const c of clients) statsById.set(c.id, emptyStat());

  for (const a of appointments) {
    const s = statsById.get(a.clientId);
    if (!s) continue;
    s.appointmentCount += 1;
    if (a.status === 'completed') {
      s.completedCount += 1;
      s.totalSpent += a.price || 0;
      if (!s.lastVisitDate || a.date > s.lastVisitDate) s.lastVisitDate = a.date;
    } else if (a.status === 'noshow') {
      s.hasNoShow = true;
    }
    if ((a.status === 'confirmed' || a.status === 'pending') && a.date >= today) s.hasFutureActive = true;
  }

  const spenders = Array.from(statsById.values())
    .filter((s) => s.completedCount >= 2 && s.totalSpent > 0)
    .map((s) => s.totalSpent)
    .sort((a, b) => b - a);
  const vipThreshold = spenders.length ? spenders[Math.max(0, Math.ceil(spenders.length * 0.2) - 1)] : Infinity;

  return { statsById, vipThreshold };
}

/** Deriva los segmentos de un cliente concreto a partir de sus métricas. */
export function segmentsFor(client: Client, stat: ClientStat, vipThreshold: number, today: string): ClientSegment[] {
  const daysSinceLast = stat.lastVisitDate ? daysBetween(stat.lastVisitDate, today) : null;
  const thresholdDays = (client.repeatInterval ?? DEFAULT_INTERVAL_WEEKS) * 7;
  const overdue = daysSinceLast != null && !stat.hasFutureActive && daysSinceLast > thresholdDays;
  const isVip = stat.completedCount >= 2 && stat.totalSpent > 0 && stat.totalSpent >= vipThreshold;
  return computeSegments({ completedCount: stat.completedCount, daysSinceLast, overdue, hasNoShow: stat.hasNoShow, isVip });
}
