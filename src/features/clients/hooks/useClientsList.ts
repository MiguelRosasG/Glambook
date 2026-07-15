import { useState, useMemo } from 'react';
import { useClientsStore } from '@/store/useClientsStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { birthdayLabelWithinDays, todayStr } from '@/utils/dateUtils';
import { buildClientStats, segmentsFor } from '../clientStats';
import type { ClientSegment } from '../clientSegments';
import type { Client } from '@/types';

export type ClientSortBy = 'name' | 'last_visit' | 'spent' | 'count';

export interface ClientListItem {
  client: Client;
  appointmentCount: number;
  totalSpent: number;
  lastVisitDate: string | null;
  birthdayLabel: string | null;
  /** Segmentos automáticos derivados de sus citas (ver clientSegments.ts). */
  segments: ClientSegment[];
}

/**
 * Hook con la lógica de listado de clientes: búsqueda por nombre/teléfono,
 * ordenación, y segmentación automática (VIP, recurrente, nuevo, en riesgo,
 * inactivo, no-show) con filtro por segmento.
 */
export function useClientsList() {
  const clients = useClientsStore((s) => s.clients);
  const appointments = useAppointmentsStore((s) => s.appointments);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<ClientSortBy>('name');
  const [segmentFilter, setSegmentFilter] = useState<ClientSegment | null>(null);

  const { items, segmentCounts } = useMemo(() => {
    const today = todayStr();

    // Métricas de TODA la cartera (para umbrales de segmento coherentes aunque
    // haya una búsqueda activa) + umbral VIP del negocio.
    const { statsById, vipThreshold } = buildClientStats(clients, appointments, today);

    const searchLc = search.toLowerCase();
    const filtered = clients.filter((c) => !search || c.name.toLowerCase().includes(searchLc) || c.phone.includes(search));

    const withStats: ClientListItem[] = filtered.map((client) => {
      const s = statsById.get(client.id)!;
      return {
        client,
        appointmentCount: s.appointmentCount,
        totalSpent: s.totalSpent,
        lastVisitDate: s.lastVisitDate,
        birthdayLabel: birthdayLabelWithinDays(client.birthday),
        segments: segmentsFor(client, s, vipThreshold, today),
      };
    });

    // Conteo por segmento (sobre el resultado de búsqueda, antes del filtro de
    // segmento) para pintar los chips con su número.
    const segmentCounts = {} as Record<ClientSegment, number>;
    for (const it of withStats) {
      for (const seg of it.segments) segmentCounts[seg] = (segmentCounts[seg] ?? 0) + 1;
    }

    const bySegment = segmentFilter ? withStats.filter((it) => it.segments.includes(segmentFilter)) : withStats;
    const sorted = bySegment.sort((a, b) => {
      if (sortBy === 'name') return a.client.name.localeCompare(b.client.name);
      if (sortBy === 'last_visit') return (a.lastVisitDate ?? '0000-00-00').localeCompare(b.lastVisitDate ?? '0000-00-00');
      if (sortBy === 'spent') return b.totalSpent - a.totalSpent;
      if (sortBy === 'count') return b.appointmentCount - a.appointmentCount;
      return 0;
    });

    return { items: sorted, segmentCounts };
  }, [clients, appointments, search, sortBy, segmentFilter]);

  return { items, segmentCounts, search, setSearch, sortBy, setSortBy, segmentFilter, setSegmentFilter };
}
