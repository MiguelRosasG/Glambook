import { IconBrandWhatsapp, IconCheck } from '@tabler/icons-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { CollapsibleAlert } from './CollapsibleAlert';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useConfigStore } from '@/store/useConfigStore';
import { Avatar } from '@/components/ui';
import { buildWhatsAppUrl, buildReminderMessage } from '@/utils/whatsapp';
import type { Appointment, Client, Service } from '@/types';

/**
 * Recordatorios de las citas de mañana por WhatsApp. Muestra cuántas quedan
 * sin recordar y permite enviar el recordatorio a cada clienta de un toque,
 * marcándola como recordada (reminderSent) para no repetir.
 */
export function TomorrowReminders() {
  const { tomorrowAppointments } = useDashboardData();
  const getClient = useClientsStore((s) => s.getClient);
  const getService = useServicesStore((s) => s.getService);
  const markReminderSent = useAppointmentsStore((s) => s.markReminderSent);
  const reminderTemplate = useConfigStore((s) => s.config.messageTemplates.reminder);

  // Solo citas activas (confirmadas o pendientes) tienen sentido de recordar.
  const active = tomorrowAppointments.filter((a) => a.status === 'confirmed' || a.status === 'pending');
  if (active.length === 0) return null;

  const pendingCount = active.filter((a) => !a.reminderSent && getClient(a.clientId)?.phone).length;

  function sendReminder(appointment: Appointment, client: Client, service: Service | undefined) {
    const msg = buildReminderMessage(
      {
        clientName: client.name,
        serviceName: service?.name ?? 'tu cita',
        date: appointment.date,
        time: appointment.time,
      },
      reminderTemplate,
    );
    window.open(buildWhatsAppUrl(client.phone, msg), '_blank');
    markReminderSent(appointment.id, true);
  }

  const countLabel = `${active.length} recordatorio${active.length !== 1 ? 's' : ''} de mañana`;

  return (
    <CollapsibleAlert
      icon={<IconBrandWhatsapp size={18} />}
      iconClass="bg-green-dim text-green"
      title={countLabel}
      subtitle={
        pendingCount > 0 ? (
          <span className="font-semibold text-amber">{pendingCount} sin recordar</span>
        ) : (
          <span className="font-semibold text-green">Todas recordadas ✓</span>
        )
      }
    >
      <div className="flex flex-col gap-1">
        {active.map((a) => {
          const client = getClient(a.clientId);
          const service = getService(a.serviceId);
          return (
            <div key={a.id} className="flex items-center gap-2.5 rounded-glam p-2">
              <Avatar name={client?.name ?? '?'} color={client?.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-text">{client?.name ?? '—'}</div>
                <div className="truncate text-[11px] text-text-3">
                  {a.time} · {service?.name ?? '—'}
                </div>
              </div>
              {a.reminderSent ? (
                <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-green">
                  <IconCheck size={13} /> Recordada
                </span>
              ) : client?.phone ? (
                <button
                  onClick={() => sendReminder(a, client, service)}
                  className="flex shrink-0 items-center gap-1 rounded-glam bg-green-dim px-2.5 py-1.5 text-[11px] font-bold text-green transition-colors active:bg-green/10"
                >
                  <IconBrandWhatsapp size={13} /> Recordar
                </button>
              ) : (
                <span className="shrink-0 text-[11px] text-text-3">Sin teléfono</span>
              )}
            </div>
          );
        })}
      </div>
    </CollapsibleAlert>
  );
}
