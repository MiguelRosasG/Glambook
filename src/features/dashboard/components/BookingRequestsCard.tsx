import { useNavigate } from 'react-router-dom';
import { IconCheck, IconX, IconWorld } from '@tabler/icons-react';
import { useBookingRequests, isOnlineRequest } from '@/features/appointments/hooks/useBookingRequests';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { Avatar, confirmAction } from '@/components/ui';
import { toast } from '@/store/useToastStore';
import { dateLabel } from '@/utils/dateUtils';
import { buildWhatsAppUrl, buildBookingConfirmedMessage } from '@/utils/whatsapp';
import { publicBase, buildPublicUrl } from '@/utils/publicUrl';
import type { Appointment } from '@/types';

/**
 * Tarjeta de "Solicitudes de reserva" del Inicio: lista las citas pendientes de
 * confirmar (las que llegan por el enlace de reserva online, más las pendientes
 * creadas a mano) con acciones rápidas Confirmar / Rechazar. Se auto-oculta si
 * no hay ninguna. Es la bandeja de entrada que faltaba tras añadir la reserva
 * online: antes una solicitud solo aparecía diluida en la agenda.
 */
export function BookingRequestsCard() {
  const requests = useBookingRequests();
  const getClient = useClientsStore((s) => s.getClient);
  const getService = useServicesStore((s) => s.getService);
  const updateAppointment = useAppointmentsStore((s) => s.updateAppointment);
  const navigate = useNavigate();

  if (requests.length === 0) return null;

  function confirm(a: Appointment) {
    updateAppointment({ id: a.id, status: 'confirmed' });

    // Avisar a la clienta por WhatsApp (1 clic, la dueña envía). El enlace de
    // gestión solo se incluye si hay dominio público configurado (si no, sería
    // un enlace roto desde la app nativa) y la cita trae token.
    const client = getClient(a.clientId);
    const service = getService(a.serviceId);
    if (client?.phone) {
      const manageUrl = publicBase() && a.manageToken ? buildPublicUrl(`/cita/${a.manageToken}`) : undefined;
      const msg = buildBookingConfirmedMessage({
        clientName: client.name,
        serviceName: service?.name ?? 'tu cita',
        date: a.date,
        time: a.time,
        manageUrl,
      });
      window.open(buildWhatsAppUrl(client.phone, msg), '_blank');
      toast('Cita confirmada · avisa por WhatsApp ✓', 'success');
    } else {
      toast('Cita confirmada ✓', 'success');
    }
  }

  function reject(a: Appointment) {
    const client = getClient(a.clientId);
    confirmAction({
      title: '¿Rechazar esta solicitud?',
      message: `${client?.name ?? 'La clienta'} no tendrá la cita. Si quieres, avísale luego por WhatsApp desde su ficha.`,
      confirmLabel: 'Rechazar',
      confirmStyle: 'danger',
      onConfirm: () => {
        updateAppointment({ id: a.id, status: 'cancelled', statusChangeReason: 'Solicitud rechazada' });
        toast('Solicitud rechazada', 'info');
      },
    });
  }

  return (
    <div className="px-5">
      <div className="mb-2.5 flex items-center gap-2">
        <h3 className="text-[13px] font-bold uppercase tracking-wide text-text-3">Solicitudes de reserva</h3>
        <span className="rounded-full bg-rose-dim px-2 py-0.5 text-[11px] font-bold text-rose">{requests.length}</span>
      </div>
      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-glam-lg border border-border bg-bg-2 shadow-glam">
        {requests.map((a) => {
          const client = getClient(a.clientId);
          const service = getService(a.serviceId);
          const online = isOnlineRequest(a);
          return (
            <div key={a.id} className="flex flex-wrap items-center gap-3 p-3">
              <button
                onClick={() => navigate(`/agenda?appt=${a.id}`)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <Avatar name={client?.name ?? '?'} color={client?.color} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] font-bold text-text">{client?.name ?? 'Clienta'}</span>
                    {online && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-dim px-1.5 py-0.5 text-[10px] font-bold text-rose">
                        <IconWorld size={10} /> Online
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-[12px] text-text-3">
                    {service?.name ?? '—'} · {dateLabel(a.date)} · {a.time}
                  </div>
                </div>
              </button>
              <div className="flex shrink-0 gap-1.5">
                <button
                  onClick={() => reject(a)}
                  aria-label="Rechazar"
                  className="flex h-9 w-9 items-center justify-center rounded-glam border border-border text-text-3 transition-colors hover:border-red/40 hover:bg-red-dim hover:text-red"
                >
                  <IconX size={17} />
                </button>
                <button
                  onClick={() => confirm(a)}
                  className="flex h-9 items-center gap-1 rounded-glam bg-green px-3 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
                >
                  <IconCheck size={16} /> Confirmar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
