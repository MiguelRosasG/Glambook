import { useNavigate } from 'react-router-dom';
import { IconCalendarX, IconBrandWhatsapp } from '@tabler/icons-react';
import { Avatar } from '@/components/ui';
import { weekdayName, dayNum } from '@/utils/dateUtils';
import { buildWhatsAppUrl } from '@/utils/whatsapp';
import type { SlotFill, SlotFillSuggestion } from '../hooks/useSlotFills';

/** Tarjeta de un hueco liberado con los clientes a quienes ofrecérselo. */
export function SlotFillCard({ slot }: { slot: SlotFill }) {
  const navigate = useNavigate();

  function offer(s: SlotFillSuggestion) {
    const when = `el ${weekdayName(slot.date)} ${dayNum(slot.date)} a las ${slot.time}`;
    const msg = `¡Hola ${s.name.split(' ')[0]}! 😊 Se me ha quedado un hueco libre ${when}${
      slot.serviceName ? ` para ${slot.serviceName.toLowerCase()}` : ''
    }. ¿Te viene bien? Te lo reservo 💕`;
    window.open(buildWhatsAppUrl(s.phone, msg), '_blank');
  }

  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-glam bg-amber-dim text-amber">
          <IconCalendarX size={18} />
        </div>
        <div className="min-w-0">
          <div className="text-[14px] font-bold text-text">
            Hueco libre · {weekdayName(slot.date)} {dayNum(slot.date)}, {slot.time}
          </div>
          <div className="text-[12px] text-text-3">
            {slot.serviceName ? `${slot.serviceName} · ` : ''}se canceló, ofréceselo a alguien
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {slot.suggestions.map((s) => (
          <div key={s.clientId} className="flex items-center gap-2.5 rounded-glam p-1.5">
            <button
              onClick={() => navigate(`/clientes/${s.clientId}`)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <Avatar name={s.name} color={s.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-text">{s.name}</div>
                <div className="truncate text-[11px] text-text-3">
                  {s.matchesWeekday ? 'suele venir ese día' : 'ya le toca'} · hace {s.weeksSince} sem
                </div>
              </div>
            </button>
            {s.phone ? (
              <button
                onClick={() => offer(s)}
                className="flex shrink-0 items-center gap-1 rounded-glam bg-green-dim px-2.5 py-1.5 text-[11px] font-bold text-green transition-colors active:bg-green/10"
              >
                <IconBrandWhatsapp size={13} /> Ofrecer
              </button>
            ) : (
              <span className="shrink-0 text-[11px] text-text-3">Sin teléfono</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
