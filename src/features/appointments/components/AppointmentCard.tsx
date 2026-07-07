import { IconClock, IconCircleCheckFilled } from '@tabler/icons-react';
import type { Appointment, AppointmentStatus } from '@/types';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useConfigStore } from '@/store/useConfigStore';
import { Avatar } from '@/components/ui';
import { minutesToHM, fmtTimeLabel } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/formatters';
import { employeeShortName } from '@/utils/employees';

const STATUS_BORDER: Record<AppointmentStatus, string> = {
  confirmed: 'border-l-green',
  pending: 'border-l-amber',
  completed: 'border-l-blue',
  cancelled: 'border-l-red',
  noshow: 'border-l-text-3',
  reschedule: 'border-l-purple',
};

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  confirmed: 'Confirmada',
  pending: 'Pendiente',
  completed: 'Completada',
  cancelled: 'Cancelada',
  noshow: 'No show',
  reschedule: 'Reagendar',
};

const STATUS_BADGE: Record<AppointmentStatus, string> = {
  confirmed: 'bg-green-dim text-green',
  pending: 'bg-amber-dim text-amber',
  completed: 'bg-blue-dim text-blue',
  cancelled: 'bg-red-dim text-red',
  noshow: 'bg-bg-4 text-text-3',
  reschedule: 'bg-purple-dim text-purple',
};

interface AppointmentCardProps {
  appointment: Appointment;
  /** Si es true, muestra también la fecha (útil en listas multi-día como el buscador). */
  showDate?: boolean;
  onClick?: () => void;
}

/** Card de cita reutilizable, replicando .appt-item de la PWA original. */
export function AppointmentCard({ appointment, showDate = false, onClick }: AppointmentCardProps) {
  const client = useClientsStore((s) => s.getClient(appointment.clientId));
  const service = useServicesStore((s) => s.getService(appointment.serviceId));
  const employee = useEmployeesStore((s) => (appointment.employeeId ? s.getEmployee(appointment.employeeId) : undefined));
  const currency = useConfigStore((s) => s.config.currency);

  return (
    <button
      onClick={onClick}
      className={[
        'flex w-full items-center gap-3 rounded-glam-lg border border-l-2 border-border bg-bg-2 p-3.5 text-left',
        'shadow-glam transition-shadow active:shadow-none',
        STATUS_BORDER[appointment.status],
      ].join(' ')}
    >
      <Avatar name={client?.name ?? '?'} color={client?.color} variant="soft" size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[14px] font-bold text-text">{client?.name ?? 'Cliente eliminado'}</span>
          {appointment.reminderSent && (
            <IconCircleCheckFilled size={14} className="shrink-0 text-green" aria-label="Recordatorio enviado" />
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1 text-[12px] text-text-3">
          <IconClock size={12} className="shrink-0" />
          <span className="truncate">
            {showDate ? `${fmtTimeLabel(appointment.date)} · ` : ''}
            {appointment.time} · {service?.name ?? 'Servicio eliminado'} · {minutesToHM(appointment.duration)}
          </span>
          {employee && (
            <span className="flex shrink-0 items-center gap-1 font-bold" style={{ color: employee.color }}>
              <span className="h-2 w-2 rounded-full" style={{ background: employee.color }} />
              {employeeShortName(employee.name)}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={['rounded-full px-2 py-0.5 text-[10px] font-bold', STATUS_BADGE[appointment.status]].join(' ')}>
          {STATUS_LABEL[appointment.status]}
        </span>
        <span className="text-[12px] font-bold text-text-2">{formatCurrency(appointment.price, currency)}</span>
      </div>
    </button>
  );
}

export { STATUS_LABEL as APPOINTMENT_STATUS_LABEL, STATUS_BADGE as APPOINTMENT_STATUS_BADGE };
