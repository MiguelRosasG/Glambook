import { useNavigate } from 'react-router-dom';
import { IconCalendarEvent, IconChevronRight } from '@tabler/icons-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { CollapsibleAlert } from './CollapsibleAlert';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { fmtDate } from '@/utils/dateUtils';

/** Fila de alerta con las citas pendientes de reagendar. */
export function RescheduleBanner() {
  const { toReschedule } = useDashboardData();
  const getClient = useClientsStore((s) => s.getClient);
  const getService = useServicesStore((s) => s.getService);
  const navigate = useNavigate();

  if (toReschedule.length === 0) return null;

  const n = toReschedule.length;
  const names = toReschedule.map((a) => getClient(a.clientId)?.name?.split(' ')[0] || '—').join(' · ');

  return (
    <CollapsibleAlert
      icon={<IconCalendarEvent size={17} />}
      iconClass="bg-amber-dim text-amber"
      title={`${n} cita${n !== 1 ? 's' : ''} por reagendar`}
      subtitle={names}
    >
      <div className="flex flex-col gap-1">
        {toReschedule.map((a) => {
          const client = getClient(a.clientId);
          const service = getService(a.serviceId);
          return (
            <button
              key={a.id}
              onClick={() => navigate(`/agenda?appt=${a.id}`)}
              className="flex items-center gap-2.5 rounded-glam p-2 text-left transition-colors hover:bg-amber/10"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-glam border border-amber/40 bg-bg-2">
                <IconCalendarEvent size={16} className="text-amber" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-text">{client?.name || '—'}</div>
                <div className="text-[11px] text-text-3">
                  {service?.name || '—'} · {fmtDate(a.date)} · {a.time}
                </div>
              </div>
              <IconChevronRight size={14} className="shrink-0 text-amber" />
            </button>
          );
        })}
      </div>
    </CollapsibleAlert>
  );
}
