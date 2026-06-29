import { IconEdit, IconClock } from '@tabler/icons-react';
import type { Service } from '@/types';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';
import { minutesToHM } from '@/utils/dateUtils';

interface ServiceListItemProps {
  service: Service;
  onClick: () => void;
}

/** Fila de servicio en Ajustes, con barra lateral de color como en la PWA original. */
export function ServiceListItem({ service, onClick }: ServiceListItemProps) {
  const currency = useConfigStore((s) => s.config.currency);

  return (
    <button
      onClick={onClick}
      className="relative flex w-full items-center gap-3.5 overflow-hidden rounded-glam-lg border border-border bg-bg-2 p-3.5 text-left"
      style={{ borderLeftWidth: 4, borderLeftColor: service.color }}
    >
      <div
        className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-glam"
        style={{ background: `${service.color}1a`, color: service.color }}
      >
        <IconClock size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-bold text-text">{service.name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-text-3">
          {minutesToHM(service.duration)} · {formatCurrency(service.price, currency)}
          {!service.active && <span className="rounded-full bg-bg-4 px-1.5 py-0.5 text-[10px] font-bold">Inactivo</span>}
        </div>
      </div>
      <IconEdit size={16} className="shrink-0 text-text-3" />
    </button>
  );
}
