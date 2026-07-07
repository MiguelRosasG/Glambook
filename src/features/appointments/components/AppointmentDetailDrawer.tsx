import { IconEdit, IconTrash, IconRefresh, IconBrandWhatsapp, IconCheck, IconCircleCheck } from '@tabler/icons-react';
import { Drawer, Button, Avatar, confirmAction } from '@/components/ui';
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_STATUS_BADGE } from './AppointmentCard';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';
import { fmtDate, minutesToHM } from '@/utils/dateUtils';
import { buildWhatsAppUrl, buildReminderMessage } from '@/utils/whatsapp';
import { toast } from '@/store/useToastStore';
import type { Appointment } from '@/types';

interface AppointmentDetailDrawerProps {
  open: boolean;
  appointment: Appointment | null;
  onClose: () => void;
  onEdit: (appointment: Appointment) => void;
  onRepeat: (appointment: Appointment) => void;
}

const STATUS_DOT_COLOR: Record<string, string> = {
  confirmed: 'var(--color-green)',
  pending: 'var(--color-amber)',
  completed: 'var(--color-blue)',
  cancelled: 'var(--color-red)',
  noshow: 'var(--color-text-3)',
  reschedule: 'var(--color-purple)',
};

/** Drawer de detalle de una cita: datos, historial de cambios de estado y acciones. */
export function AppointmentDetailDrawer({ open, appointment, onClose, onEdit, onRepeat }: AppointmentDetailDrawerProps) {
  const getClient = useClientsStore((s) => s.getClient);
  const getService = useServicesStore((s) => s.getService);
  const getEmployee = useEmployeesStore((s) => s.getEmployee);
  const removeAppointment = useAppointmentsStore((s) => s.removeAppointment);
  const updateAppointment = useAppointmentsStore((s) => s.updateAppointment);
  const markReminderSent = useAppointmentsStore((s) => s.markReminderSent);
  const currency = useConfigStore((s) => s.config.currency);
  const reminderTemplate = useConfigStore((s) => s.config.messageTemplates.reminder);

  if (!appointment) return null;

  const currentAppointment = appointment;
  const client = getClient(currentAppointment.clientId);
  const service = getService(currentAppointment.serviceId);
  const employee = currentAppointment.employeeId ? getEmployee(currentAppointment.employeeId) : undefined;
  const isActive = currentAppointment.status === 'confirmed' || currentAppointment.status === 'pending';

  function handleDelete() {
    confirmAction({
      title: '¿Eliminar esta cita?',
      message: 'Esta acción no se puede deshacer.',
      confirmLabel: 'Eliminar',
      confirmStyle: 'danger',
      onConfirm: () => {
        removeAppointment(currentAppointment.id);
        toast('Cita eliminada', 'success');
        onClose();
      },
    });
  }

  function handleComplete() {
    updateAppointment({ id: currentAppointment.id, status: 'completed' });
    toast('Cita completada ✨', 'success');
    onClose();
    confirmAction({
      title: '¿Agendar próxima cita?',
      message: `Programa ya la siguiente visita de ${client?.name ?? 'tu clienta'} para que no se te escape.`,
      confirmLabel: 'Sí, agendar',
      cancelLabel: 'Ahora no',
      confirmStyle: 'primary',
      onConfirm: () => onRepeat(currentAppointment),
    });
  }

  function handleWhatsApp() {
    if (!client?.phone) return;
    const msg = buildReminderMessage(
      {
        clientName: client.name,
        serviceName: service?.name ?? 'tu cita',
        date: currentAppointment.date,
        time: currentAppointment.time,
      },
      reminderTemplate,
    );
    window.open(buildWhatsAppUrl(client.phone, msg), '_blank');
    markReminderSent(currentAppointment.id, true);
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Detalle de la cita"
      footer={
        <div className="flex w-full flex-col gap-2.5">
          {isActive && (
            <Button variant="primary" block onClick={handleComplete}>
              <IconCircleCheck size={16} /> Completar cita
            </Button>
          )}
          <div className="flex gap-2.5">
            {client?.phone && (
              <Button variant="success" onClick={handleWhatsApp} title="Enviar mensaje de WhatsApp">
                <IconBrandWhatsapp size={16} />
              </Button>
            )}
            <Button variant="ghost" block onClick={() => onEdit(appointment)}>
              <IconEdit size={16} /> Editar
            </Button>
            <Button variant="success" onClick={() => onRepeat(appointment)} title="Repetir cita">
              <IconRefresh size={16} />
            </Button>
            <Button variant="danger" onClick={handleDelete} title="Eliminar">
              <IconTrash size={16} />
            </Button>
          </div>
        </div>
      }
    >
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={client?.name ?? '?'} color={client?.color} size="lg" variant="solid" />
        <div>
          <div className="text-[16px] font-bold text-text">{client?.name ?? 'Cliente eliminado'}</div>
          <div className="text-[13px] text-text-3">{client?.phone}</div>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <DetailField label="Servicio" value={service?.name ?? '—'} />
        <DetailField label="Precio" value={formatCurrency(appointment.price, currency)} />
        <DetailField label="Fecha" value={fmtDate(appointment.date)} />
        <DetailField label="Hora" value={`${appointment.time} (${minutesToHM(appointment.duration)})`} />
        {appointment.employeeId && (
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wide text-text-3">Profesional</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold text-text">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: employee?.color ?? 'var(--color-text-3)' }} />
              {employee?.name ?? 'Profesional eliminada'}
            </div>
          </div>
        )}
      </div>

      <div className="mb-4">
        <span className="text-[11px] font-bold uppercase tracking-wide text-text-3">Estado</span>
        <div className="mt-1.5">
          <span
            className={[
              'inline-flex rounded-full px-2.5 py-1 text-[12px] font-bold',
              APPOINTMENT_STATUS_BADGE[appointment.status],
            ].join(' ')}
          >
            {APPOINTMENT_STATUS_LABEL[appointment.status]}
          </span>
        </div>
      </div>

      {client?.phone && (
        <div className="mb-4 flex items-center gap-1.5 text-[12px]">
          {appointment.reminderSent ? (
            <span className="flex items-center gap-1 font-semibold text-green">
              <IconCheck size={14} /> Recordatorio enviado
            </span>
          ) : (
            <span className="text-text-3">Recordatorio de WhatsApp sin enviar</span>
          )}
        </div>
      )}

      {appointment.notes && (
        <div className="mb-4">
          <span className="text-[11px] font-bold uppercase tracking-wide text-text-3">Notas</span>
          <p className="mt-1 text-[14px] text-text">{appointment.notes}</p>
        </div>
      )}

      {appointment.history.length > 0 && (
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wide text-text-3">Historial</span>
          <div className="mt-1.5 flex flex-col">
            {[...appointment.history].reverse().map((h, i) => (
              <div key={i} className="flex gap-2.5 border-b border-border py-2 last:border-0">
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ background: STATUS_DOT_COLOR[h.status] }}
                />
                <div>
                  <div className="text-[12px] font-bold text-text">→ {APPOINTMENT_STATUS_LABEL[h.status]}</div>
                  {h.reason && <div className="text-[12px] italic text-text-2">"{h.reason}"</div>}
                  <div className="text-[11px] text-text-3">
                    {fmtDate(h.date)} {h.time}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Drawer>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-wide text-text-3">{label}</div>
      <div className="mt-0.5 text-[14px] font-semibold text-text">{value}</div>
    </div>
  );
}
