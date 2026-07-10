import { useMemo } from 'react';
import { IconClockHour4, IconShare } from '@tabler/icons-react';
import { useDayTimeline, freeSlotLabel } from '@/features/agenda/hooks/useDayTimeline';
import { todayStr, timeToMinutes } from '@/utils/dateUtils';
import { buildFreeSlotsMessage } from '@/utils/whatsapp';
import { shareText } from '@/utils/share';
import { useConfigStore } from '@/store/useConfigStore';

/** Duración mínima (min) de un hueco para que merezca la pena ofrecerlo. */
const MIN_SLOT_MINUTES = 30;

/**
 * Tarjeta del Inicio que muestra los huecos libres que quedan HOY y permite
 * difundirlos de un toque (WhatsApp, estado, historia de Instagram...). Ataca
 * el tiempo muerto: en vez de dejar pasar un hueco vacío, lo ofreces. Reutiliza
 * el cálculo de huecos del timeline de la Agenda.
 */
/** `bare`: sin el margen lateral (px-5), para colocarla dentro de una rejilla. */
export function FreeSlotsBanner({ bare = false }: { bare?: boolean }) {
  const today = todayStr();
  const { entries, isDayOpen } = useDayTimeline(today);
  const freeSlotsTemplate = useConfigStore((s) => s.config.messageTemplates.freeSlots);

  const slots = useMemo(() => {
    // Redondeamos "ahora" al siguiente cuarto de hora para no mostrar minutos sueltos.
    const rawNow = timeToMinutes(new Date().toTimeString().slice(0, 5));
    const nowMin = Math.ceil(rawNow / 15) * 15;

    return entries
      .filter((e) => e.type === 'free')
      .map((e) => ({ start: Math.max(e.startMin, nowMin), end: e.endMin }))
      .filter((b) => b.end - b.start >= MIN_SLOT_MINUTES)
      .map((b) => freeSlotLabel(b.start, b.end));
  }, [entries]);

  if (!isDayOpen || slots.length === 0) return null;

  function handleShare() {
    void shareText(buildFreeSlotsMessage({ slots: slots.map((s) => s.range) }, freeSlotsTemplate));
  }

  return (
    <div className={bare ? 'h-full' : 'px-5'}>
      <div className="h-full overflow-hidden rounded-glam-lg border border-border bg-bg-2 shadow-glam">
        <div className="flex h-full items-center gap-3 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-glam bg-blue-dim text-blue">
            <IconClockHour4 size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-bold text-text">
              {slots.length} hueco{slots.length !== 1 ? 's' : ''} libre{slots.length !== 1 ? 's' : ''} hoy
            </div>
            <div className="mt-0.5 truncate text-[12px] text-text-3">
              {slots.map((s) => s.range).join(' · ')}
            </div>
          </div>
          <button
            onClick={handleShare}
            className="flex shrink-0 items-center gap-1 rounded-glam bg-accent-grad px-3 py-1.5 text-[12px] font-bold text-white transition active:brightness-95"
          >
            <IconShare size={14} /> Compartir
          </button>
        </div>
      </div>
    </div>
  );
}
