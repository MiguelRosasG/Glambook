import { IconLock, IconRepeat } from '@tabler/icons-react';
import type { GridItem } from '../../hooks/useAgendaColumns';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useConfigStore } from '@/store/useConfigStore';
import { minutesToTime } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/formatters';
import { STATUS_BORDER } from '@/features/appointments/statusStyles';
import type { Appointment, TimeBlock } from '@/types';

/** Escala vertical de la rejilla: 72px por hora. */
export const PX_PER_MIN = 1.2;
/** Al pinchar en un hueco, la hora se redondea hacia abajo a bloques de 15'. */
export const SNAP_MIN = 15;

/** Posición y tamaño de una tarjeta dentro de su columna. */
export function itemStyle(item: GridItem, gridStartMin: number) {
  return {
    top: (item.startMin - gridStartMin) * PX_PER_MIN + 1,
    height: Math.max((item.endMin - item.startMin) * PX_PER_MIN - 2, 20),
    left: `calc(${(item.lane * 100) / item.lanes}% + 3px)`,
    width: `calc(${100 / item.lanes}% - 6px)`,
  };
}

export function AppointmentCard({
  item,
  gridStartMin,
  tintColor,
  onSelect,
}: {
  item: GridItem & { kind: 'appointment' };
  gridStartMin: number;
  /** Color de la profesional: tiñe suavemente la tarjeta (estilo Fresha). */
  tintColor?: string;
  onSelect: (a: Appointment) => void;
}) {
  const appointment = item.appointment;
  const client = useClientsStore((s) => s.getClient(appointment.clientId));
  const service = useServicesStore((s) => s.getService(appointment.serviceId));
  const currency = useConfigStore((s) => s.config.currency);
  const heightPx = (item.endMin - item.startMin) * PX_PER_MIN;

  return (
    <button
      onClick={() => onSelect(appointment)}
      className={[
        'absolute z-[1] overflow-hidden rounded-glam border border-border border-l-[3px] bg-bg-2 px-2 py-1 text-left shadow-glam transition-[filter] hover:brightness-[0.97]',
        STATUS_BORDER[appointment.status],
      ].join(' ')}
      style={{
        ...itemStyle(item, gridStartMin),
        ...(tintColor ? { background: `color-mix(in srgb, ${tintColor} 12%, var(--color-bg-2))` } : {}),
      }}
      title={`${client?.name ?? 'Cliente eliminado'} · ${service?.name ?? '—'} · ${formatCurrency(appointment.price, currency)}`}
    >
      {heightPx >= 44 && (
        <div className="text-[10px] leading-tight text-text-3">
          {minutesToTime(item.startMin)} - {minutesToTime(item.endMin)}
        </div>
      )}
      <div className="truncate text-[12px] font-bold leading-tight text-text">
        {client?.name ?? 'Cliente eliminado'}
      </div>
      {heightPx >= 62 && (
        <div className="truncate text-[11px] leading-tight text-text-2">{service?.name ?? '—'}</div>
      )}
    </button>
  );
}

export function BlockCard({
  item,
  gridStartMin,
  onSelect,
}: {
  item: GridItem & { kind: 'block' };
  gridStartMin: number;
  onSelect: (b: TimeBlock) => void;
}) {
  const block = item.block;
  const heightPx = (item.endMin - item.startMin) * PX_PER_MIN;

  return (
    <button
      onClick={() => onSelect(block)}
      className="absolute z-[1] overflow-hidden rounded-glam border border-border bg-bg-3 px-2 py-1 text-left transition-colors hover:bg-bg-4"
      style={{
        ...itemStyle(item, gridStartMin),
        backgroundImage:
          'repeating-linear-gradient(45deg, transparent, transparent 6px, var(--color-border) 6px, var(--color-border) 7px)',
      }}
      title={block.reason || 'Bloqueado'}
    >
      <div className="flex items-center gap-1 text-[11px] font-bold leading-tight text-text-2">
        <IconLock size={11} className="shrink-0" />
        <span className="truncate">{block.reason || 'Bloqueado'}</span>
        {block.recurrence && block.recurrence.length > 0 && <IconRepeat size={11} className="shrink-0 text-rose" />}
      </div>
      {heightPx >= 40 && (
        <div className="text-[10px] leading-tight text-text-3">
          {minutesToTime(item.startMin)} - {minutesToTime(item.endMin)}
        </div>
      )}
    </button>
  );
}
