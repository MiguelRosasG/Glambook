import type { StatsPeriod } from '../hooks/useStatsData';

const OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
  { value: 'all', label: 'Histórico' },
];

/** Conmutador de periodo (Mes / Año / Histórico) para la cabecera de Ingresos. */
export function PeriodSelector({ value, onChange }: { value: StatsPeriod; onChange: (period: StatsPeriod) => void }) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-glam bg-bg-3 p-1">
      {OPTIONS.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={[
              'rounded-[9px] px-3 py-1 text-[12px] font-bold transition-colors',
              active ? 'bg-bg-2 text-text shadow-glam' : 'text-text-3 hover:text-text-2',
            ].join(' ')}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
