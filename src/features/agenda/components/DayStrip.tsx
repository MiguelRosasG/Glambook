import { useEffect, useRef } from 'react';
import { useDayStrip, type OccupancyLevel } from '../hooks/useDayStrip';
import { useUIStore } from '@/store/useUIStore';
import { dayLetter, dayNum, isFirstOfMonth, monthYearLabel } from '@/utils/dateUtils';

const LEVEL_COLOR: Record<OccupancyLevel, string> = {
  empty: 'transparent',
  low: 'var(--color-green)',
  mid: 'var(--color-amber)',
  full: 'var(--color-rose)',
};

/**
 * Strip de días deslizable infinito. Genera más días dinámicamente al
 * acercarse a cualquiera de los dos bordes (ver useDayStrip.handleScroll).
 */
export function DayStrip() {
  const { items, handleScroll } = useDayStrip();
  const selectedDate = useUIStore((s) => s.selectedDate);
  const setSelectedDate = useUIStore((s) => s.setSelectedDate);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedChipRef = useRef<HTMLButtonElement>(null);
  const hasScrolledToSelection = useRef(false);

  // Track whether the user is scrolling (vs tapping) to avoid selecting
  // a day chip that the finger passed over while swiping.
  const scrollLeftAtDown = useRef(0);
  const didScrollSinceDown = useRef(false);

  useEffect(() => {
    if (hasScrolledToSelection.current) return;
    selectedChipRef.current?.scrollIntoView({ inline: 'center', behavior: 'instant' });
    hasScrolledToSelection.current = true;
  }, []);

  function handlePointerDown() {
    scrollLeftAtDown.current = containerRef.current?.scrollLeft ?? 0;
    didScrollSinceDown.current = false;
  }

  function handleContainerScroll(el: HTMLDivElement) {
    if (Math.abs(el.scrollLeft - scrollLeftAtDown.current) > 4) {
      didScrollSinceDown.current = true;
    }
    handleScroll(el);
  }

  function handleDayClick(date: string) {
    if (!didScrollSinceDown.current) {
      setSelectedDate(date);
    }
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onScroll={(e) => handleContainerScroll(e.currentTarget)}
      className="flex gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none]"
    >
      {items.map((item) => {
        const isSelected = item.date === selectedDate;
        return (
          <div key={item.date} className="flex shrink-0 items-end gap-2">
            {isFirstOfMonth(item.date) && (
              <span className="self-end pb-2.5 text-[10px] font-bold uppercase tracking-wide text-text-3 whitespace-nowrap">
                {monthYearLabel(item.date)}
              </span>
            )}
            <button
              ref={isSelected ? selectedChipRef : undefined}
              onClick={() => handleDayClick(item.date)}
              className={[
                'flex w-12 shrink-0 flex-col items-center gap-1 rounded-glam border-[1.5px] px-1.5 py-2.5 transition-colors',
                isSelected ? 'border-rose bg-rose' : item.isToday ? 'border-rose bg-bg-2' : 'border-border bg-bg-2',
              ].join(' ')}
            >
              <span className={['text-[10px] font-bold uppercase', isSelected ? 'text-white' : 'text-text-3'].join(' ')}>
                {dayLetter(item.date)}
              </span>
              <span
                className={[
                  'text-[18px] font-bold leading-tight',
                  isSelected ? 'text-white' : item.isToday ? 'text-rose' : 'text-text',
                ].join(' ')}
              >
                {dayNum(item.date)}
              </span>
              <span className="h-[3px] w-full overflow-hidden rounded-full bg-bg-4">
                <span
                  className="block h-full rounded-full transition-all"
                  style={{
                    width: `${item.occupancyPct < 8 && item.occupancyPct > 0 ? 8 : item.occupancyPct}%`,
                    background: isSelected ? '#fff' : LEVEL_COLOR[item.occupancyLevel],
                  }}
                />
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
