import { SelectMenu, type SelectMenuOption } from '@/components/ui';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useBlocksStore } from '@/store/useBlocksStore';
import { timeToMinutes } from '@/utils/dateUtils';
import { blocksForDate } from '@/utils/blocks';
import { occupiesSameAgenda } from '@/utils/employees';

interface TimeSlotSelectProps {
  date: string;
  value: string;
  duration: number;
  onChange: (time: string) => void;
  /** Id de la cita que se está editando, para no marcarla como conflicto contra sí misma. */
  excludeAppointmentId?: string;
  /** Profesional de la cita ('' o null = sin asignar). Solo bloquean su agenda. */
  employeeId?: string | null;
}

/**
 * Selector de hora que deshabilita automáticamente los horarios que
 * causarían solapamiento con otra cita ya existente ese día (de la misma
 * agenda: la de la profesional elegida, o todas si está sin asignar).
 */
export function TimeSlotSelect({ date, value, duration, onChange, excludeAppointmentId, employeeId }: TimeSlotSelectProps) {
  const { getAvailableTimeSlots, isDateAllowed } = useWorkingHours();
  const appointments = useAppointmentsStore((s) => s.appointments);
  const blocks = useBlocksStore((s) => s.blocks);
  const dayAppointments = appointments.filter((a) => a.date === date);

  if (!isDateAllowed(date)) {
    return <SelectMenu variant="sheet" label="Hora" value="" onChange={() => {}} options={[]} placeholder="Día cerrado" disabled />;
  }

  const forEmployee = employeeId || null;
  const slots = getAvailableTimeSlots(date);
  const activeOthers = dayAppointments.filter(
    (a) =>
      a.id !== excludeAppointmentId &&
      a.status !== 'cancelled' &&
      a.status !== 'noshow' &&
      occupiesSameAgenda(a.employeeId, forEmployee),
  );
  const dayBlocks = blocksForDate(blocks, date).filter((b) => occupiesSameAgenda(b.employeeId, forEmployee));

  // Una franja queda bloqueada si solapa con otra cita activa o con un bloqueo.
  const busyRanges: { start: number; end: number }[] = [
    ...activeOthers.map((a) => ({ start: timeToMinutes(a.time), end: timeToMinutes(a.time) + (a.duration || 60) })),
    ...dayBlocks.map((b) => ({ start: timeToMinutes(b.start), end: timeToMinutes(b.end) })),
  ];

  function isBlocked(slot: string): boolean {
    const slotStart = timeToMinutes(slot);
    const slotEnd = slotStart + duration;
    return busyRanges.some((r) => slotStart < r.end && slotEnd > r.start);
  }

  const options: SelectMenuOption[] = slots.map((slot) => ({
    value: slot,
    label: slot,
    disabled: isBlocked(slot),
  }));

  return (
    <SelectMenu
      variant="sheet"
      optionAlign="center"
      label="Hora"
      value={value}
      onChange={onChange}
      options={options}
      placeholder="— Selecciona hora —"
    />
  );
}
