import { Chip, Input } from '@/components/ui';
import { STATUS_REASON_CHIPS, STATUSES_REQUIRING_REASON } from '@/types';
import type { AppointmentStatus } from '@/types';

interface StatusReasonPickerProps {
  status: AppointmentStatus;
  reason: string;
  onReasonChange: (reason: string) => void;
}

/**
 * Chips de motivo rápido + campo libre, mostrados solo cuando el estado
 * elegido es cancelada/reagendar/noshow. El motivo queda registrado en el
 * historial de la cita (ver appointmentsService.appendHistoryIfStatusChanged).
 */
export function StatusReasonPicker({ status, reason, onReasonChange }: StatusReasonPickerProps) {
  if (!STATUSES_REQUIRING_REASON.includes(status)) return null;

  const chips = STATUS_REASON_CHIPS[status] ?? [];

  return (
    <div className="-mt-2 mb-3.5">
      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <Chip key={chip} active={reason === chip} onClick={() => onReasonChange(chip)}>
            {chip}
          </Chip>
        ))}
      </div>
      <Input
        value={reason}
        onChange={(e) => onReasonChange(e.target.value)}
        placeholder="Motivo (opcional)..."
        className="mt-2 py-2 text-[13px]"
      />
    </div>
  );
}
