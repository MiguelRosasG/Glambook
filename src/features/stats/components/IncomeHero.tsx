import { IconTrendingUp, IconTrendingDown } from '@tabler/icons-react';
import { formatCurrency } from '@/utils/formatters';
import type { PeriodAgg } from '../hooks/useStatsData';

export interface HeroComparison {
  percentChange: number | null;
  previousLabel: string;
  previousRevenue: number;
}

interface IncomeHeroProps {
  agg: PeriodAgg;
  currency: string;
  /** Solo en el periodo "mes": comparación con el mes anterior. */
  comparison: HeroComparison | null;
}

/**
 * Tarjeta principal de Ingresos: degradado verde (dinero) con la cifra grande
 * del periodo, nº de citas, ticket medio y, en modo mes, la variación vs el mes
 * anterior. Es el "titular" de la pantalla.
 */
export function IncomeHero({ agg, currency, comparison }: IncomeHeroProps) {
  const pct = comparison?.percentChange ?? null;
  const positive = pct !== null && pct >= 0;

  return (
    <div
      className="relative overflow-hidden rounded-glam-xl p-5 text-white shadow-glam-lg"
      style={{ backgroundImage: 'linear-gradient(135deg, #4e9478, #6cb595)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-[12px] font-bold uppercase tracking-wide text-white/80">Ingresos · {agg.label}</div>
        {pct !== null && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[12px] font-bold">
            {positive ? <IconTrendingUp size={13} /> : <IconTrendingDown size={13} />}
            {positive ? '+' : ''}
            {Math.round(pct)}%
          </span>
        )}
      </div>

      <div className="mt-2 font-display text-[34px] font-bold leading-none tabular-nums">
        {formatCurrency(agg.revenue, currency)}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-white/85">
        <span>
          {agg.count} cita{agg.count !== 1 ? 's' : ''}
        </span>
        <span className="opacity-50">·</span>
        <span>Ticket medio {formatCurrency(agg.avgTicket, currency)}</span>
        {comparison && (
          <>
            <span className="opacity-50">·</span>
            <span>
              vs {formatCurrency(comparison.previousRevenue, currency)} {comparison.previousLabel}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
