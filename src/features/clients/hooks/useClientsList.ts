import { useState, useMemo } from 'react';
import { useClientsStore } from '@/store/useClientsStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { birthdayLabelWithinDays } from '@/utils/dateUtils';
import type { Client } from '@/types';

export type ClientSortBy = 'name' | 'last_visit' | 'spent' | 'count';

export interface ClientListItem {
  client: Client;
  appointmentCount: number;
  totalSpent: number;
  lastVisitDate: string | null;
  birthdayLabel: string | null;
}

/**
 * Hook con la lógica de listado de clientes: búsqueda por nombre/teléfono
 * y ordenación por nombre, última visita, total gastado o número de citas.
 * Equivalente a la lógica que vivía dentro de renderClients() en la PWA original.
 */
export function useClientsList() {
  const clients = useClientsStore((s) => s.clients);
  const appointments = useAppointmentsStore((s) => s.appointments);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<ClientSortBy>('name');

  const items: ClientListItem[] = useMemo(() => {
    const filtered = clients.filter(
      (c) =>
        !search ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search),
    );

    const withStats: ClientListItem[] = filtered.map((client) => {
      const clientAppts = appointments
        .filter((a) => a.clientId === client.id)
        .sort((a, b) => b.date.localeCompare(a.date));

      return {
        client,
        appointmentCount: clientAppts.length,
        totalSpent: clientAppts.reduce((sum, a) => sum + (a.price || 0), 0),
        lastVisitDate: clientAppts[0]?.date ?? null,
        birthdayLabel: birthdayLabelWithinDays(client.birthday),
      };
    });

    return withStats.sort((a, b) => {
      if (sortBy === 'name') return a.client.name.localeCompare(b.client.name);
      if (sortBy === 'last_visit') return (a.lastVisitDate ?? '0000-00-00').localeCompare(b.lastVisitDate ?? '0000-00-00');
      if (sortBy === 'spent') return b.totalSpent - a.totalSpent;
      if (sortBy === 'count') return b.appointmentCount - a.appointmentCount;
      return 0;
    });
  }, [clients, appointments, search, sortBy]);

  return { items, search, setSearch, sortBy, setSortBy };
}
