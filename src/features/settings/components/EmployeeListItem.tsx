import { IconEdit } from '@tabler/icons-react';
import type { Employee } from '@/types';
import { Avatar } from '@/components/ui';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { todayStr } from '@/utils/dateUtils';

interface EmployeeListItemProps {
  employee: Employee;
  onClick: () => void;
}

/** Fila de profesional en Ajustes → Equipo, con su avatar de color. */
export function EmployeeListItem({ employee, onClick }: EmployeeListItemProps) {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const today = todayStr();
  const futureCount = appointments.filter(
    (a) => a.employeeId === employee.id && a.date >= today && a.status !== 'cancelled',
  ).length;

  return (
    <button
      onClick={onClick}
      className="relative flex w-full items-center gap-3.5 overflow-hidden rounded-glam-lg border border-border bg-bg-2 p-3.5 text-left"
      style={{ borderLeftWidth: 4, borderLeftColor: employee.color }}
    >
      <Avatar name={employee.name} color={employee.color} size="sm" variant="soft" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-bold text-text">{employee.name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-text-3">
          {futureCount > 0 ? `${futureCount} cita${futureCount !== 1 ? 's' : ''} próxima${futureCount !== 1 ? 's' : ''}` : 'Sin citas próximas'}
          {!employee.active && <span className="rounded-full bg-bg-4 px-1.5 py-0.5 text-[10px] font-bold">Inactiva</span>}
        </div>
      </div>
      <IconEdit size={16} className="shrink-0 text-text-3" />
    </button>
  );
}
