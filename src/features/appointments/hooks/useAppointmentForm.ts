import { useState } from 'react';
import type { Appointment, AppointmentStatus, Client } from '@/types';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useBlocksStore } from '@/store/useBlocksStore';
import { useConfigStore } from '@/store/useConfigStore';
import { validateAppointmentForm } from '@/utils/validators';
import { toast } from '@/store/useToastStore';
import { todayStr, timeToMinutes } from '@/utils/dateUtils';
import { blocksForDate } from '@/utils/blocks';
import { occupiesSameAgenda } from '@/utils/employees';

interface UseAppointmentFormOptions {
  /** Si se pasa, el formulario edita esta cita. Si no, crea una nueva. */
  editingAppointment?: Appointment | null;
  /** Fecha y hora prerellenadas al crear (ej. desde un hueco libre del timeline). */
  initialDate?: string;
  initialTime?: string;
  /** Profesional prerellenada al crear (ej. el filtro activo de la agenda). */
  initialEmployeeId?: string | null;
  onSaved?: () => void;
}

/**
 * Hook que encapsula todo el estado y la lógica de guardado del formulario
 * de cita: selección de clienta/servicio, fecha/hora, estado con motivo,
 * notas y etiquetas. Equivalente a saveAppt() + todo el manejo de variables
 * sueltas que había en el index.html original.
 */
export function useAppointmentForm({ editingAppointment, initialDate, initialTime, initialEmployeeId, onSaved }: UseAppointmentFormOptions) {
  const createAppointment = useAppointmentsStore((s) => s.createAppointment);
  const updateAppointment = useAppointmentsStore((s) => s.updateAppointment);
  const appointments = useAppointmentsStore((s) => s.appointments);
  const blocks = useBlocksStore((s) => s.blocks);
  const getService = useServicesStore((s) => s.getService);
  const currency = useConfigStore((s) => s.config.currency);

  const [clientId, setClientId] = useState(editingAppointment?.clientId ?? '');
  const [serviceId, setServiceId] = useState(editingAppointment?.serviceId ?? '');
  // '' = sin asignar (se traduce a null al guardar). Al editar manda la cita;
  // al crear, el filtro de profesional activo en la agenda (si lo hay).
  const [employeeId, setEmployeeId] = useState(editingAppointment?.employeeId ?? initialEmployeeId ?? '');
  const [date, setDate] = useState(editingAppointment?.date ?? initialDate ?? todayStr());
  const [time, setTime] = useState(editingAppointment?.time ?? initialTime ?? '');
  const [status, setStatus] = useState<AppointmentStatus>(editingAppointment?.status ?? 'confirmed');
  const [statusReason, setStatusReason] = useState('');
  const [price, setPrice] = useState(editingAppointment?.price ?? 0);
  const [duration, setDuration] = useState(editingAppointment?.duration ?? 60);
  const [notes, setNotes] = useState(editingAppointment?.notes ?? '');

  // Al elegir un servicio nuevo (solo en creación, no pisar valores ya editados manualmente)
  function handleSelectService(newServiceId: string) {
    setServiceId(newServiceId);
    if (!editingAppointment) {
      const service = getService(newServiceId);
      if (service) {
        setPrice(service.price);
        setDuration(service.duration);
      }
    }
  }

  function handleSelectClient(client: Client) {
    setClientId(client.id);
  }

  function save(): boolean {
    const error = validateAppointmentForm({ clientId, serviceId, date, time });
    if (error) {
      toast(error, 'error');
      return false;
    }

    // La cita no debe solaparse por DURACIÓN con otra cita activa ni con un
    // bloqueo: el hueco puede ser de 15 min pero el servicio durar más. El
    // conflicto por hora exacta del store no cubre esto. Solo compiten las
    // ocupaciones que comparten agenda (misma profesional o sin asignar).
    const savedEmployeeId = employeeId || null;
    const startMin = timeToMinutes(time);
    const endMin = startMin + duration;
    const busyRanges = [
      ...appointments
        .filter(
          (a) =>
            a.date === date &&
            a.id !== editingAppointment?.id &&
            a.status !== 'cancelled' &&
            a.status !== 'noshow' &&
            occupiesSameAgenda(a.employeeId, savedEmployeeId),
        )
        .map((a) => ({ start: timeToMinutes(a.time), end: timeToMinutes(a.time) + (a.duration || 60) })),
      ...blocksForDate(blocks, date)
        .filter((b) => occupiesSameAgenda(b.employeeId, savedEmployeeId))
        .map((b) => ({ start: timeToMinutes(b.start), end: timeToMinutes(b.end) })),
    ];
    if (busyRanges.some((r) => startMin < r.end && endMin > r.start)) {
      toast('No cabe: ese servicio se solapa con otra cita o bloqueo', 'error');
      return false;
    }

    if (editingAppointment) {
      const { conflict } = updateAppointment({
        id: editingAppointment.id,
        clientId,
        serviceId,
        employeeId: savedEmployeeId,
        date,
        time,
        status,
        price,
        duration,
        notes,
        statusChangeReason: statusReason,
      });
      if (conflict) {
        toast(`Ya hay una cita a las ${time}`, 'error');
        return false;
      }
      toast('Cita actualizada', 'success');
    } else {
      const { conflict } = createAppointment({
        clientId,
        serviceId,
        employeeId: savedEmployeeId,
        date,
        time,
        status,
        price,
        duration,
        notes,
        tags: [],
        reminderSent: false,
      });
      if (conflict) {
        toast(`Ya hay una cita a las ${time}`, 'error');
        return false;
      }
      toast('Cita creada ✨', 'success');
    }

    onSaved?.();
    return true;
  }

  return {
    clientId,
    serviceId,
    employeeId,
    date,
    time,
    status,
    statusReason,
    price,
    duration,
    notes,
    currency,
    setEmployeeId,
    setDate,
    setTime,
    setStatus,
    setStatusReason,
    setPrice,
    setDuration,
    setNotes,
    handleSelectClient,
    handleSelectService,
    clearClient: () => setClientId(''),
    save,
  };
}
