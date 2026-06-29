import { IconRefresh, IconAlertTriangle, IconCalendarPlus } from '@tabler/icons-react';
import { Drawer, Button, DateField } from '@/components/ui';
import { useRepeatAppointment } from '../hooks/useRepeatAppointment';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { TimeSlotSelect } from './TimeSlotSelect';
import { fmtDate } from '@/utils/dateUtils';
import type { Appointment } from '@/types';

interface RepeatAppointmentDrawerProps {
  open: boolean;
  appointment: Appointment | null;
  onClose: () => void;
}

/** Drawer para crear la siguiente cita de una clienta recurrente, X semanas después. */
export function RepeatAppointmentDrawer({ open, appointment, onClose }: RepeatAppointmentDrawerProps) {
  const client = useClientsStore((s) => (appointment ? s.getClient(appointment.clientId) : undefined));
  const service = useServicesStore((s) => (appointment ? s.getService(appointment.serviceId) : undefined));
  const repeat = useRepeatAppointment(appointment, onClose);
  const { isDateAllowed } = useWorkingHours();

  if (!appointment) return null;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Repetir cita"
      footer={
        <Button variant="primary" block onClick={repeat.confirm}>
          <IconCalendarPlus size={16} /> Crear cita
        </Button>
      }
    >
      <div className="mb-4 flex items-center gap-3 rounded-glam bg-bg-3 p-3.5">
        <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full bg-green-dim text-green">
          <IconRefresh size={18} />
        </div>
        <div>
          <div className="text-[14px] font-bold text-text">{client?.name ?? '—'}</div>
          <div className="text-[12px] text-text-3">
            {service?.name ?? '—'} · {fmtDate(appointment.date)} {appointment.time}
          </div>
        </div>
      </div>

      <div className="mb-3.5">
        <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">Repetir en</label>
        <div className="flex gap-2">
          {repeat.weekOptions.map((w) => (
            <button
              key={w}
              onClick={() => repeat.changeWeeks(w)}
              className={[
                'flex-1 rounded-glam border-[1.5px] py-2 text-[13px] font-bold transition-colors',
                repeat.weeks === w ? 'border-green bg-green-dim text-green' : 'border-border-2 bg-bg-3 text-text-2',
              ].join(' ')}
            >
              {w} sem
            </button>
          ))}
        </div>
      </div>

      <DateField label="Fecha calculada" value={repeat.date} onChange={repeat.setDate} isDateDisabled={(d) => !isDateAllowed(d)} />
      {repeat.isDateBlocked && (
        <div className="-mt-2 mb-3.5 flex items-center gap-1.5 text-[12px] font-semibold text-amber">
          <IconAlertTriangle size={14} /> Día cerrado según tus horarios
        </div>
      )}

      <TimeSlotSelect date={repeat.date} value={repeat.time} duration={appointment.duration} onChange={repeat.setTime} />

      <p className="text-[11px] text-text-3">Mismo servicio y precio que la cita original · se crea como confirmada</p>
    </Drawer>
  );
}
