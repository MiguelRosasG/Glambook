import { useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconChevronsLeft, IconChevronsRight } from '@tabler/icons-react';
import { parseDate, dateToStr, todayStr } from '@/utils/dateUtils';

const MONTH_NAMES_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DAY_HEADERS_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

interface MiniCalendarProps {
  /** Fecha seleccionada en formato YYYY-MM-DD (o '' si ninguna). */
  value: string;
  onSelect: (date: string) => void;
  /** Si devuelve true, el día se muestra deshabilitado y no se puede elegir (p. ej. días cerrados). */
  isDateDisabled?: (date: string) => boolean;
}

/**
 * Grid mensual de selección de fecha, independiente del store (a diferencia de
 * CalendarGrid, acoplado a las citas). Navega mes a mes y año a año, para que
 * elegir un cumpleaños de hace décadas no requiera cientos de clics.
 */
export function MiniCalendar({ value, onSelect, isDateDisabled }: MiniCalendarProps) {
  const initial = value ? parseDate(value) : new Date();
  const [month, setMonth] = useState(initial.getMonth());
  const [year, setYear] = useState(initial.getFullYear());

  const today = todayStr();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDow = (firstDay.getDay() + 6) % 7; // lunes = 0
  const totalDays = lastDay.getDate();
  // Siempre 6 filas (42 celdas) para que la altura no cambie entre meses y los
  // botones de debajo no se muevan.
  const totalCells = 42;

  function shiftMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setMonth(d.getMonth());
    setYear(d.getFullYear());
  }

  const cells = Array.from({ length: totalCells }, (_, i) => {
    const dayN = i - startDow + 1;
    if (dayN < 1 || dayN > totalDays) return null;
    return dateToStr(new Date(year, month, dayN));
  });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1">
          <NavBtn onClick={() => setYear((y) => y - 1)} ariaLabel="Año anterior"><IconChevronsLeft size={16} /></NavBtn>
          <NavBtn onClick={() => shiftMonth(-1)} ariaLabel="Mes anterior"><IconChevronLeft size={16} /></NavBtn>
        </div>
        <span className="font-display text-[15px] font-bold text-text">
          {MONTH_NAMES_ES[month]} {year}
        </span>
        <div className="flex gap-1">
          <NavBtn onClick={() => shiftMonth(1)} ariaLabel="Mes siguiente"><IconChevronRight size={16} /></NavBtn>
          <NavBtn onClick={() => setYear((y) => y + 1)} ariaLabel="Año siguiente"><IconChevronsRight size={16} /></NavBtn>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {DAY_HEADERS_ES.map((d) => (
          <div key={d} className="py-1 text-center text-[11px] font-bold text-text-3">
            {d}
          </div>
        ))}

        {cells.map((date, i) => {
          // Las celdas vacías mantienen la misma altura que un día: si no, una fila
          // entera de relleno (p. ej. la 6ª de algunos meses) colapsaría a 0px y el
          // calendario cambiaría de alto según el mes.
          if (!date) return <div key={i} className="h-9" />;
          const isSelected = date === value;
          const isToday = date === today;
          const isDisabled = !isSelected && isDateDisabled?.(date);
          return (
            <button
              key={date}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelect(date)}
              className={[
                'flex h-9 items-center justify-center rounded-glam border-[1.5px] text-[13px] font-bold transition-colors',
                isSelected
                  ? 'border-rose bg-rose text-white'
                  : isDisabled
                    ? 'cursor-not-allowed border-transparent text-text-3 line-through opacity-40'
                    : isToday
                      ? 'border-rose text-rose'
                      : 'border-transparent text-text hover:bg-bg-3 active:bg-bg-3',
              ].join(' ')}
            >
              {parseDate(date).getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NavBtn({ onClick, ariaLabel, children }: { onClick: () => void; ariaLabel: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-2 transition-colors hover:bg-bg-3 active:bg-bg-3"
    >
      {children}
    </button>
  );
}
