import { useMemo, useState } from 'react';
import { Drawer, Button, SelectMenu, DateField, NumberField, Textarea } from '@/components/ui';
import { ClientSearchInput } from './ClientSearchInput';
import { TimeSlotSelect } from './TimeSlotSelect';
import { StatusReasonPicker } from './StatusReasonPicker';
import { ClientFormDrawer } from '@/features/clients/components';
import { useAppointmentForm } from '../hooks/useAppointmentForm';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import type { Appointment, AppointmentStatus } from '@/types';

interface AppointmentFormDrawerProps {
  open: boolean;
  onClose: () => void;
  editingAppointment?: Appointment | null;
  initialDate?: string;
  initialTime?: string;
  /** Profesional prerellenada al crear (ej. el filtro activo de la agenda). */
  initialEmployeeId?: string | null;
}

const STATUS_OPTIONS: { value: AppointmentStatus; label: string }[] = [
  { value: 'confirmed', label: 'Confirmada' },
  { value: 'completed', label: 'Completada' },
  { value: 'reschedule', label: 'Reagendar' },
  { value: 'cancelled', label: 'Cancelada' },
  { value: 'noshow', label: 'No show' },
];

/** Drawer de creación/edición de cita. Composición de ClientSearchInput + TimeSlotSelect + StatusReasonPicker. */
export function AppointmentFormDrawer({ open, onClose, editingAppointment, initialDate, initialTime, initialEmployeeId }: AppointmentFormDrawerProps) {
  const allServices = useServicesStore((s) => s.services);
  const services = allServices.filter((s) => s.active);
  const allEmployees = useEmployeesStore((s) => s.employees);
  const { isDateAllowed } = useWorkingHours();

  // null = cerrado; un string (puede ser vacío) = abierto con ese nombre prerellenado.
  const [newClientName, setNewClientName] = useState<string | null>(null);

  const form = useAppointmentForm({
    editingAppointment,
    initialDate,
    initialTime,
    initialEmployeeId,
    onSaved: onClose,
  });

  // El selector de profesional solo aparece si el negocio tiene equipo. Se
  // incluyen las inactivas solo si la cita editada ya la tenía asignada (para
  // no "perderla" al abrir el formulario).
  const selectableEmployees = allEmployees.filter((e) => e.active || e.id === form.employeeId);
  const employeeOptions = [
    { value: '', label: 'Sin asignar' },
    ...selectableEmployees.map((e) => ({ value: e.id, label: e.name })),
  ];

  // "Pendiente" ya no se ofrece para citas nuevas, pero si editas una cita
  // antigua que estaba en pendiente, mantenemos la opción para no cambiársela.
  const statusOptions = useMemo(() => {
    if (editingAppointment?.status === 'pending') {
      return [{ value: 'pending' as AppointmentStatus, label: 'Pendiente' }, ...STATUS_OPTIONS];
    }
    return STATUS_OPTIONS;
  }, [editingAppointment?.status]);

  const serviceOptions = services.map((s) => ({
    value: s.id,
    label: `${s.name} · ${s.duration}min · ${s.price}${form.currency}`,
  }));

  // Abre el formulario completo de clienta (en vez de crear una vacía al vuelo).
  // Al guardar, la clienta recién creada queda seleccionada en la cita.
  function handleCreateNewClient(prefilledName?: string) {
    setNewClientName(prefilledName ?? '');
  }

  return (
    <>
    <Drawer
      open={open}
      onClose={onClose}
      behind={newClientName !== null}
      title={editingAppointment ? 'Editar cita' : 'Nueva cita'}
      footer={
        <Button variant="primary" block onClick={form.save}>
          {editingAppointment ? 'Guardar cambios' : 'Crear cita'}
        </Button>
      }
    >
      <div className="mb-3.5">
        <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">Cliente</label>
        <ClientSearchInput
          selectedClientId={form.clientId}
          onSelect={form.handleSelectClient}
          onClear={form.clearClient}
          onCreateNew={handleCreateNewClient}
        />
      </div>

      <SelectMenu
        label="Servicio"
        value={form.serviceId}
        onChange={form.handleSelectService}
        options={serviceOptions}
        placeholder="— Selecciona servicio —"
      />

      {selectableEmployees.length > 0 && (
        <SelectMenu
          label="Profesional"
          value={form.employeeId}
          onChange={form.setEmployeeId}
          options={employeeOptions}
        />
      )}

      <div className="mb-3.5 grid grid-cols-2 gap-3 [&>div]:mb-0">
        <DateField label="Fecha" value={form.date} onChange={form.setDate} isDateDisabled={(d) => !isDateAllowed(d)} />
        <TimeSlotSelect
          date={form.date}
          value={form.time}
          duration={form.duration}
          onChange={form.setTime}
          excludeAppointmentId={editingAppointment?.id}
          employeeId={form.employeeId}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <NumberField label={`Precio (${form.currency})`} value={form.price} onChange={form.setPrice} decimal />
        <NumberField label="Duración (min)" value={form.duration} onChange={form.setDuration} />
      </div>

      <SelectMenu
        label="Estado"
        value={form.status}
        onChange={(v) => form.setStatus(v as AppointmentStatus)}
        options={statusOptions}
      />

      <StatusReasonPicker status={form.status} reason={form.statusReason} onReasonChange={form.setStatusReason} />

      <Textarea label="Notas" value={form.notes} onChange={(e) => form.setNotes(e.target.value)} placeholder="Notas de la cita..." />
    </Drawer>

    {/* key fuerza remontar el formulario para que se prerellene el nombre tecleado en el buscador. */}
    <ClientFormDrawer
      key={newClientName ?? 'closed'}
      open={newClientName !== null}
      initialName={newClientName ?? ''}
      onClose={() => setNewClientName(null)}
      onSaved={(client) => form.handleSelectClient(client)}
    />
    </>
  );
}
