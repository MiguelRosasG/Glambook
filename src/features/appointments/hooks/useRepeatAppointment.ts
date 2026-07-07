import { useState, useEffect } from 'react';
import type { Appointment, AppointmentStatus } from '@/types';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { addWeeks } from '@/utils/dateUtils';
import { toast } from '@/store/useToastStore';

const WEEK_OPTIONS = [1, 2, 3, 4, 6];

/**
 * Hook con la lógica de "Repetir cita": calcula la fecha sugerida según
 * el intervalo elegido (recordando el preferido por clienta), valida el
 * horario laboral, y crea la nueva cita con los mismos datos.
 */
export function useRepeatAppointment(sourceAppointment: Appointment | null, onCreated?: () => void) {
  const client = useClientsStore((s) => (sourceAppointment ? s.getClient(sourceAppointment.clientId) : undefined));
  const updateClient = useClientsStore((s) => s.updateClient);
  const createAppointment = useAppointmentsStore((s) => s.createAppointment);
  const { isDateAllowed } = useWorkingHours();

  const [weeks, setWeeks] = useState(3);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [status, setStatus] = useState<AppointmentStatus>('confirmed');

  useEffect(() => {
    if (!sourceAppointment) return;
    const preferredWeeks = client?.repeatInterval ?? 3;
    setWeeks(preferredWeeks);
    setDate(addWeeks(sourceAppointment.date, preferredWeeks));
    setTime(sourceAppointment.time);
    setStatus('confirmed');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceAppointment?.id]);

  function changeWeeks(n: number) {
    if (!sourceAppointment) return;
    setWeeks(n);
    setDate(addWeeks(sourceAppointment.date, n));
  }

  function confirm(): boolean {
    if (!sourceAppointment) return false;
    if (!date || !time) {
      toast('Indica fecha y hora', 'error');
      return false;
    }

    const { conflict } = createAppointment({
      clientId: sourceAppointment.clientId,
      serviceId: sourceAppointment.serviceId,
      employeeId: sourceAppointment.employeeId,
      date,
      time,
      status,
      price: sourceAppointment.price,
      duration: sourceAppointment.duration,
      notes: '',
      tags: [],
      reminderSent: false,
    });

    if (conflict) {
      toast(`Ya hay una cita a las ${time}`, 'error');
      return false;
    }

    // Recuerda el intervalo preferido de esta clienta para la próxima vez
    if (client && client.repeatInterval !== weeks) {
      updateClient({ id: client.id, repeatInterval: weeks });
    }

    toast('Cita creada ✨', 'success');
    onCreated?.();
    return true;
  }

  return {
    weeks,
    date,
    time,
    status,
    isDateBlocked: date ? !isDateAllowed(date) : false,
    weekOptions: WEEK_OPTIONS,
    changeWeeks,
    setDate,
    setTime,
    setStatus,
    confirm,
  };
}
