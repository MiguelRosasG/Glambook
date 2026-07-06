import { IconTrendingUp, IconTrendingDown } from '@tabler/icons-react';
import type { MonthComparison } from '../hooks/useStatsData';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';

interface MonthComparisonCardProps {
  comparison: MonthComparison;
}

/**
 * Tarjeta "Este mes vs anterior": ingresos del mes en curso comparados con el
 * mes previo, con la variación porcentual. Equivalente a la estadística que ya
 * existía en la PWA original.
 */
export function MonthComparisonCard({ comparison }: MonthComparisonCardProps) {
  const currency = useConfigStore((s) => s.config.currency);
  const { currentRevenue, currentCount, previousRevenue, previousLabel, percentChange } = comparison;

  const positive = percentChange !== null && percentChange >= 0;

  return (
    <div>
      <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wide text-text-3">Este mes vs anterior</h3>
      <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wide text-text-3">Este mes</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-[24px] font-bold text-text">
                {formatCurrency(currentRevenue, currency)}
              </span>
              <span className="truncate text-[12px] text-text-3">
                vs {formatCurrency(previousRevenue, currency)} {previousLabel}
              </span>
            </div>
            <div className="mt-1 text-[12px] text-rose">
              {currentCount} cita{currentCount !== 1 ? 's' : ''} completada{currentCount !== 1 ? 's' : ''}
            </div>
          </div>
          {percentChange !== null && (
            <span
              className={[
                'flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold',
                positive ? 'bg-green-dim text-green' : 'bg-red-dim text-red',
              ].join(' ')}
            >
              {positive ? <IconTrendingUp size={14} /> : <IconTrendingDown size={14} />}
              {positive ? '+' : ''}
              {Math.round(percentChange)}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
