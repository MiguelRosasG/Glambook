import { useMemo } from 'react';
import { useClientsStore } from '@/store/useClientsStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { todayStr } from '@/utils/dateUtils';
import { buildClientStats, segmentsFor } from '../clientStats';
import type { ClientSegment } from '../clientSegments';

/** Segmentos automáticos de un cliente concreto (para su ficha). */
export function useClientSegments(clientId: string): ClientSegment[] {
  const clients = useClientsStore((s) => s.clients);
  const appointments = useAppointmentsStore((s) => s.appointments);

  return useMemo(() => {
    const today = todayStr();
    const { statsById, vipThreshold } = buildClientStats(clients, appointments, today);
    const client = clients.find((c) => c.id === clientId);
    const stat = statsById.get(clientId);
    if (!client || !stat) return [];
    return segmentsFor(client, stat, vipThreshold, today);
  }, [clients, appointments, clientId]);
}
