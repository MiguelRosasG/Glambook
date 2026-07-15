import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { IconEdit, IconTrash, IconCalendarPlus, IconSun, IconMoonStars } from '@tabler/icons-react';
import { useClientsStore } from '@/store/useClientsStore';
import { useConfigStore } from '@/store/useConfigStore';
import { useClientDetailStats } from '../hooks/useClientDetailStats';
import { useClientSegments } from '../hooks/useClientSegments';
import { SEGMENT_META } from '../clientSegments';
import { ClientFormDrawer } from '../components/ClientFormDrawer';
import { AppointmentCard } from '@/features/appointments/components';
import { Avatar, Button, EmptyState, confirmAction } from '@/components/ui';
import { formatPhone, formatCurrency } from '@/utils/formatters';
import { toast } from '@/store/useToastStore';
import { IconUsers } from '@tabler/icons-react';

const HISTORY_INITIAL = 5;
const HISTORY_STEP = 10;

/** Ficha de cliente: datos, stats calculadas (servicio favorito, próxima cita, total gastado) y sus citas. */
export default function ClientDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const client = useClientsStore((s) => (id ? s.getClient(id) : undefined));
  const removeClient = useClientsStore((s) => s.removeClient);
  const currency = useConfigStore((s) => s.config.currency);
  const stats = useClientDetailStats(id ?? '');
  const segments = useClientSegments(id ?? '');
  const [editOpen, setEditOpen] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(HISTORY_INITIAL);

  if (!client) {
    return (
      <EmptyState icon={<IconUsers size={32} />} title="Cliente no encontrado" description="Puede que haya sido eliminado" />
    );
  }

  function handleDelete() {
    const futureCount = stats.futureAppointments.length;
    const title = futureCount > 0 ? `${client!.name} tiene ${futureCount} cita${futureCount > 1 ? 's' : ''} futura${futureCount > 1 ? 's' : ''}` : `¿Eliminar a ${client!.name}?`;
    const message =
      futureCount > 0
        ? '¿Eliminar cliente y todas sus citas? Esta acción no se puede deshacer.'
        : 'Se eliminarán también todas sus citas. Esta acción no se puede deshacer.';

    confirmAction({
      title,
      message,
      confirmLabel: 'Eliminar',
      confirmStyle: 'danger',
      onConfirm: () => {
        removeClient(client!.id);
        toast('Cliente eliminado', 'success');
        navigate('/clientes');
      },
    });
  }

  return (
    <div className="flex flex-col gap-5 pb-6 pt-4">
      <div className="flex items-center gap-3.5 px-5">
        <Avatar name={client.name} color={client.color} size="lg" variant="solid" />
        <div className="flex-1">
          <h2 className="font-display text-[18px] font-bold text-text">{client.name}</h2>
          <p className="text-[13px] text-text-3">{formatPhone(client.phone)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {client.availability !== 'any' && (
              <span
                className={[
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
                  client.availability === 'morning' ? 'bg-gold-dim text-gold' : 'bg-blue-dim text-blue',
                ].join(' ')}
              >
                {client.availability === 'morning' ? <IconSun size={12} /> : <IconMoonStars size={12} />}
                {client.availability === 'morning' ? 'Disponible mañanas' : 'Disponible tardes'}
              </span>
            )}
            {segments.map((seg) => (
              <span
                key={seg}
                title={SEGMENT_META[seg].hint}
                className={['inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold', SEGMENT_META[seg].chipClass].join(' ')}
              >
                {SEGMENT_META[seg].label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 px-5">
        <StatBox label="Citas" value={String(stats.totalCount)} />
        <StatBox label="Gastado" value={formatCurrency(stats.totalSpent, currency)} />
        <StatBox label="Favorito" value={stats.favoriteServiceName ?? '—'} small />
      </div>

      {stats.nextAppointment && (
        <div className="px-5">
          <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wide text-text-3">Próxima cita</h3>
          <AppointmentCard appointment={stats.nextAppointment} showDate onClick={() => navigate('/agenda')} />
        </div>
      )}

      {client.notes && (
        <div className="px-5">
          <h3 className="mb-1.5 text-[12px] font-bold uppercase tracking-wide text-text-3">Notas</h3>
          <p className="text-[14px] text-text">{client.notes}</p>
        </div>
      )}

      <div className="flex gap-2.5 px-5">
        <Button variant="ghost" block onClick={() => setEditOpen(true)}>
          <IconEdit size={16} /> Editar
        </Button>
        <Button variant="primary" onClick={() => navigate('/agenda')}>
          <IconCalendarPlus size={16} />
        </Button>
        <Button variant="danger" onClick={handleDelete}>
          <IconTrash size={16} />
        </Button>
      </div>

      {stats.futureAppointments.length > 1 && (
        <div className="flex flex-col gap-2.5 px-5">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-text-3">Próximas citas</h3>
          {stats.futureAppointments.slice(1).map((a) => (
            <AppointmentCard key={a.id} appointment={a} showDate onClick={() => navigate('/agenda')} />
          ))}
        </div>
      )}

      {stats.pastAppointments.length > 0 && (
        <div className="flex flex-col gap-2.5 px-5">
          <h3 className="text-[12px] font-bold uppercase tracking-wide text-text-3">
            Historial ({stats.pastAppointments.length})
          </h3>
          {stats.pastAppointments.slice(0, historyLimit).map((a) => (
            <AppointmentCard key={a.id} appointment={a} showDate onClick={() => navigate('/agenda')} />
          ))}
          {stats.pastAppointments.length > historyLimit && (
            <button
              onClick={() => setHistoryLimit((l) => l + HISTORY_STEP)}
              className="mt-0.5 rounded-glam border border-border bg-bg-2 py-2.5 text-[13px] font-bold text-rose transition-colors active:bg-bg-3"
            >
              Cargar más ({stats.pastAppointments.length - historyLimit} restantes)
            </button>
          )}
        </div>
      )}

      <ClientFormDrawer open={editOpen} onClose={() => setEditOpen(false)} editingClient={client} />
    </div>
  );
}

function StatBox({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-3 text-center">
      <div className={['font-display font-bold text-text', small ? 'text-[13px] truncate' : 'text-[18px]'].join(' ')}>
        {value}
      </div>
      <div className="mt-0.5 text-[11px] font-semibold text-text-3">{label}</div>
    </div>
  );
}
