import { useState } from 'react';
import type { Employee, WorkingHours } from '@/types';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { validateRequiredText } from '@/utils/validators';
import { todayStr } from '@/utils/dateUtils';
import { toast } from '@/store/useToastStore';
import { confirmAction } from '@/components/ui';
import { PALETTE_COLORS } from '@/utils/formatters';

/**
 * Hook con la gestión del equipo (profesionales): crear, editar y eliminar,
 * con aviso si hay citas futuras asignadas que quedarían sin profesional.
 * Mismo patrón que useServiceManagement: las citas no se tocan al eliminar
 * (el id queda colgando y la UI simplemente deja de mostrar la profesional).
 */
export function useEmployeeManagement() {
  const employees = useEmployeesStore((s) => s.employees);
  const addEmployee = useEmployeesStore((s) => s.addEmployee);
  const updateEmployee = useEmployeesStore((s) => s.updateEmployee);
  const removeEmployee = useEmployeesStore((s) => s.removeEmployee);
  const appointments = useAppointmentsStore((s) => s.appointments);

  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  function openCreateForm() {
    setEditingEmployee(null);
    setFormOpen(true);
  }

  function openEditForm(employee: Employee) {
    setEditingEmployee(employee);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingEmployee(null);
  }

  function save(input: { name: string; color: string; active: boolean; workingHours: WorkingHours | null }): boolean {
    const nameCheck = validateRequiredText(input.name, 'El nombre');
    if (!nameCheck.valid) {
      toast(nameCheck.error, 'error');
      return false;
    }

    if (editingEmployee) {
      updateEmployee({ id: editingEmployee.id, ...input });
      toast('Profesional actualizada', 'success');
    } else {
      addEmployee(input);
      toast('Profesional añadida', 'success');
    }
    closeForm();
    return true;
  }

  /** Citas futuras no canceladas asignadas a esta profesional, para el aviso de borrado. */
  function countFutureAppointments(employeeId: string): number {
    const today = todayStr();
    return appointments.filter((a) => a.employeeId === employeeId && a.date >= today && a.status !== 'cancelled').length;
  }

  function deleteEmployee(employee: Employee): void {
    const futureCount = countFutureAppointments(employee.id);
    const title =
      futureCount > 0
        ? `${employee.name} tiene ${futureCount} cita${futureCount > 1 ? 's' : ''} futura${futureCount > 1 ? 's' : ''}`
        : `¿Eliminar a ${employee.name}?`;
    const message =
      futureCount > 0
        ? 'Las citas no se eliminarán pero quedarán sin profesional asignada. Consejo: si solo deja de trabajar aquí, márcala como inactiva en vez de eliminarla (su histórico se conserva).'
        : 'Sus citas pasadas quedarán sin profesional asignada. Esta acción no se puede deshacer.';

    confirmAction({
      title,
      message,
      confirmLabel: 'Eliminar',
      confirmStyle: 'danger',
      onConfirm: () => {
        removeEmployee(employee.id);
        closeForm();
        toast('Profesional eliminada', 'success');
      },
    });
  }

  return {
    employees,
    editingEmployee,
    formOpen,
    openCreateForm,
    openEditForm,
    closeForm,
    save,
    deleteEmployee,
    paletteColors: PALETTE_COLORS,
  };
}
