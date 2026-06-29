import { IconCalendarOff } from '@tabler/icons-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { AppointmentCard } from '@/features/appointments/components/AppointmentCard';
import { EmptyState } from '@/components/ui';
import type { Appointment } from '@/types';

interface TodayAppointmentsListProps {
  onSelectAppointment: (appointment: Appointment) => void;
}

/** Lista de citas del día de hoy, o un estado vacío útil si no hay ninguna. */
export function TodayAppointmentsList({ onSelectAppointment }: TodayAppointmentsListProps) {
  const { todayAppointments } = useDashboardData();

  if (todayAppointments.length === 0) {
    return (
      <EmptyState
        icon={<IconCalendarOff size={32} />}
        title="Sin citas hoy"
        description="Pulsa el botón + en Agenda para añadir una"
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5 px-5">
      {todayAppointments.map((a) => (
        <AppointmentCard key={a.id} appointment={a} onClick={() => onSelectAppointment(a)} />
      ))}
    </div>
  );
}
