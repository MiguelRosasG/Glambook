import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { useCalendarMonth } from '../hooks/useCalendarMonth';

const LEGEND_ITEMS = [
  { color: '#5a9478', label: 'Confirmada' },
  { color: '#c4853a', label: 'Pendiente' },
  { color: '#5a7eb8', label: 'Completada' },
  { color: '#c9485a', label: 'Cancelada' },
];

interface CalendarGridProps {
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}

/** Grid mensual de calendario con navegación y puntos de color por estado de cita. */
export function CalendarGrid({ selectedDate, onSelectDate }: CalendarGridProps) {
  const { cells, monthLabel, dayHeaders, goPrevMonth, goNextMonth } = useCalendarMonth();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={goPrevMonth} className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-2">
          <IconChevronLeft size={17} />
        </button>
        <span className="font-display text-[17px] font-bold text-text">{monthLabel}</span>
        <button onClick={goNextMonth} className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-2">
          <IconChevronRight size={17} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {dayHeaders.map((d) => (
          <div key={d} className="py-1 text-center text-[11px] font-bold text-text-3">
            {d}
          </div>
        ))}

        {cells.map((cell, i) => {
          // Las celdas vacías mantienen la altura de un día: si no, una fila entera
          // de relleno colapsaría a 0px y el grid cambiaría de alto según el mes.
          if (!cell.date) return <div key={i} className="h-12" />;
          const isSelected = cell.date === selectedDate;
          const isClosed = !isSelected && cell.isClosed;

          return (
            <button
              key={cell.date}
              disabled={isClosed}
              onClick={() => onSelectDate(cell.date!)}
              className={[
                'flex h-12 flex-col items-center justify-center gap-1 rounded-glam border-[1.5px] transition-colors',
                isSelected
                  ? 'border-rose bg-rose text-white'
                  : isClosed
                    ? 'cursor-not-allowed border-transparent text-text-3 line-through opacity-40'
                    : cell.isToday
                      ? 'border-rose text-rose'
                      : 'border-transparent text-text hover:bg-bg-3',
              ].join(' ')}
            >
              <span className="text-[13px] font-bold">{cell.dayNum}</span>
              <span className="flex h-1.5 items-center gap-0.5">
                {cell.dotColors.map((color, idx) => (
                  <span
                    key={idx}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: isSelected ? '#fff' : color }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-3">
        {LEGEND_ITEMS.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5 text-[11px] text-text-3">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
