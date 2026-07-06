import { useState } from 'react';
import type { Service } from '@/types';
import { useServicesStore } from '@/store/useServicesStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { validateRequiredText, validatePrice, validateDuration } from '@/utils/validators';
import { todayStr } from '@/utils/dateUtils';
import { toast } from '@/store/useToastStore';
import { confirmAction } from '@/components/ui';
import { PALETTE_COLORS } from '@/utils/formatters';

/**
 * Hook con la gestión de servicios: crear, editar y eliminar con aviso si
 * hay citas futuras que quedarían sin servicio asignado (no se eliminan
 * las citas, solo se desvinculan). Misma lógica que deleteService() en la
 * PWA original, expresada sin window.confirm bloqueante.
 */
export function useServiceManagement() {
  const services = useServicesStore((s) => s.services);
  const addService = useServicesStore((s) => s.addService);
  const updateService = useServicesStore((s) => s.updateService);
  const removeService = useServicesStore((s) => s.removeService);
  const appointments = useAppointmentsStore((s) => s.appointments);

  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  function openCreateForm() {
    setEditingService(null);
    setFormOpen(true);
  }

  function openEditForm(service: Service) {
    setEditingService(service);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingService(null);
  }

  function save(input: { name: string; duration: number; price: number; color: string; active: boolean }): boolean {
    const nameCheck = validateRequiredText(input.name, 'El nombre del servicio');
    if (!nameCheck.valid) {
      toast(nameCheck.error, 'error');
      return false;
    }
    if (!validatePrice(input.price).valid) {
      toast('El precio no puede ser negativo', 'error');
      return false;
    }
    if (!validateDuration(input.duration).valid) {
      toast('La duración debe ser mayor que 0', 'error');
      return false;
    }

    if (editingService) {
      updateService({ id: editingService.id, ...input });
      toast('Servicio actualizado', 'success');
    } else {
      addService(input);
      toast('Servicio creado', 'success');
    }
    closeForm();
    return true;
  }

  /** Cuenta las citas futuras no canceladas que usan este servicio, para mostrar el aviso antes de eliminar. */
  function countFutureAppointments(serviceId: string): number {
    const today = todayStr();
    return appointments.filter((a) => a.serviceId === serviceId && a.date >= today && a.status !== 'cancelled').length;
  }

  function deleteService(service: Service): void {
    const futureCount = countFutureAppointments(service.id);
    const title = futureCount > 0 ? `"${service.name}" tiene ${futureCount} cita${futureCount > 1 ? 's' : ''} futura${futureCount > 1 ? 's' : ''}` : `¿Eliminar "${service.name}"?`;
    const message =
      futureCount > 0
        ? 'Las citas no se eliminarán pero quedarán sin servicio asignado. ¿Eliminar el servicio?'
        : 'Esta acción no se puede deshacer.';

    confirmAction({
      title,
      message,
      confirmLabel: 'Eliminar',
      confirmStyle: 'danger',
      onConfirm: () => {
        removeService(service.id);
        // Cerrar el formulario: si no, el drawer se queda abierto mostrando el
        // servicio recién borrado y parece que sigue existiendo.
        closeForm();
        toast('Servicio eliminado', 'success');
      },
    });
  }

  return {
    services,
    editingService,
    formOpen,
    openCreateForm,
    openEditForm,
    closeForm,
    save,
    deleteService,
    paletteColors: PALETTE_COLORS,
  };
}
