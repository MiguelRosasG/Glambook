import { IconChevronDown, IconSun, IconMoonStars } from '@tabler/icons-react';
import { Avatar } from '@/components/ui';
import { formatPhone, formatCurrency } from '@/utils/formatters';
import { fmtDate } from '@/utils/dateUtils';
import { useConfigStore } from '@/store/useConfigStore';
import { SEGMENT_META } from '../clientSegments';
import type { ClientListItem, ClientSortBy } from '../hooks/useClientsList';

interface ClientsTableProps {
  items: ClientListItem[];
  sortBy: ClientSortBy;
  onSort: (sortBy: ClientSortBy) => void;
  onOpen: (clientId: string) => void;
}

const COLUMNS: { label: string; sortKey?: ClientSortBy; align?: 'right' }[] = [
  { label: 'Clienta', sortKey: 'name' },
  { label: 'Teléfono' },
  { label: 'Última visita', sortKey: 'last_visit' },
  { label: 'Citas', sortKey: 'count', align: 'right' },
  { label: 'Total gastado', sortKey: 'spent', align: 'right' },
];

/**
 * Tabla de clientas de ESCRITORIO: columnas densas con ordenación al pinchar
 * la cabecera (sustituye en lg al selector de orden + filas del móvil).
 */
export function ClientsTable({ items, sortBy, onSort, onOpen }: ClientsTableProps) {
  const currency = useConfigStore((s) => s.config.currency);

  return (
    <div className="mx-5 overflow-hidden rounded-glam-lg border border-border bg-bg-2 shadow-glam">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border">
            {COLUMNS.map(({ label, sortKey, align }) => {
              const active = sortKey === sortBy;
              return (
                <th key={label} className={['px-4 py-0 font-normal', align === 'right' ? 'text-right' : ''].join(' ')}>
                  {sortKey ? (
                    <button
                      onClick={() => onSort(sortKey)}
                      className={[
                        'inline-flex items-center gap-1 py-3 text-[11px] font-bold uppercase tracking-wide transition-colors',
                        active ? 'text-rose' : 'text-text-3 hover:text-text-2',
                      ].join(' ')}
                    >
                      {label}
                      {active && <IconChevronDown size={12} />}
                    </button>
                  ) : (
                    <span className="inline-block py-3 text-[11px] font-bold uppercase tracking-wide text-text-3">
                      {label}
                    </span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {items.map(({ client, appointmentCount, totalSpent, lastVisitDate, birthdayLabel, segments }) => (
            <tr
              key={client.id}
              onClick={() => onOpen(client.id)}
              className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-bg-3"
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={client.name} color={client.color} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[14px] font-bold text-text">{client.name}</span>
                      {client.availability !== 'any' && (
                        <span
                          className={[
                            'inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                            client.availability === 'morning' ? 'bg-gold-dim text-gold' : 'bg-blue-dim text-blue',
                          ].join(' ')}
                        >
                          {client.availability === 'morning' ? <IconSun size={10} /> : <IconMoonStars size={10} />}
                          {client.availability === 'morning' ? 'Mañanas' : 'Tardes'}
                        </span>
                      )}
                    </div>
                    {birthdayLabel && (
                      <div className="text-[11px] font-semibold text-rose">🎂 Cumpleaños {birthdayLabel}</div>
                    )}
                    {segments.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {segments.map((seg) => (
                          <span
                            key={seg}
                            className={['inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold', SEGMENT_META[seg].chipClass].join(' ')}
                          >
                            {SEGMENT_META[seg].label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-[13px] text-text-2">{formatPhone(client.phone) || '—'}</td>
              <td className="px-4 py-3 text-[13px] text-text-2">{lastVisitDate ? fmtDate(lastVisitDate) : '—'}</td>
              <td className="px-4 py-3 text-right text-[13px] font-semibold tabular-nums text-text-2">
                {appointmentCount}
              </td>
              <td className="px-4 py-3 text-right text-[13px] font-bold tabular-nums text-text">
                {formatCurrency(totalSpent, currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
