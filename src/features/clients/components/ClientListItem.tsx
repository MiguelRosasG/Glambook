import { IconSun, IconMoonStars } from '@tabler/icons-react';
import { Avatar } from '@/components/ui';
import { formatPhone, formatCurrency } from '@/utils/formatters';
import { fmtDate } from '@/utils/dateUtils';
import { useConfigStore } from '@/store/useConfigStore';
import { SEGMENT_META } from '../clientSegments';
import type { ClientListItem as ClientListItemData, ClientSortBy } from '../hooks/useClientsList';

interface ClientListItemProps {
  item: ClientListItemData;
  sortBy: ClientSortBy;
  onClick: () => void;
}

/** Fila de la lista de clientes: avatar, teléfono, disponibilidad, cumpleaños y métrica según ordenación. */
export function ClientListItemRow({ item, sortBy, onClick }: ClientListItemProps) {
  const currency = useConfigStore((s) => s.config.currency);
  const { client, appointmentCount, totalSpent, lastVisitDate, birthdayLabel, segments } = item;

  const rightTop = sortBy === 'spent' ? formatCurrency(totalSpent, currency) : `${appointmentCount} cita${appointmentCount !== 1 ? 's' : ''}`;
  const rightBottom = sortBy === 'spent' ? `${appointmentCount} cita${appointmentCount !== 1 ? 's' : ''}` : lastVisitDate ? fmtDate(lastVisitDate) : '';

  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 border-b border-border px-5 py-3.5 text-left transition-colors active:bg-bg-3"
    >
      <Avatar name={client.name} color={client.color} size="md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-bold text-text">{client.name}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          {formatPhone(client.phone) && <span className="text-[12px] text-text-3">{formatPhone(client.phone)}</span>}
          {client.availability !== 'any' && (
            <span
              className={[
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold',
                client.availability === 'morning' ? 'bg-gold-dim text-gold' : 'bg-blue-dim text-blue',
              ].join(' ')}
            >
              {client.availability === 'morning' ? <IconSun size={11} /> : <IconMoonStars size={11} />}
              {client.availability === 'morning' ? 'Mañanas' : 'Tardes'}
            </span>
          )}
          {segments.map((seg) => (
            <span
              key={seg}
              className={['inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-bold', SEGMENT_META[seg].chipClass].join(' ')}
            >
              {SEGMENT_META[seg].label}
            </span>
          ))}
        </div>
        {birthdayLabel && <div className="mt-0.5 text-[11px] font-semibold text-rose">🎂 Cumpleaños {birthdayLabel}</div>}
      </div>
      <div className="shrink-0 text-right">
        <div className="text-[12px] font-bold text-text-2">{rightTop}</div>
        {rightBottom && <div className="text-[11px] text-text-3" title="Última cita">{rightBottom}</div>}
      </div>
    </button>
  );
}
