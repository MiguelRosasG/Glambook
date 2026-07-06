import type { MonthlyStat } from '../hooks/useStatsData';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';

interface RevenueChartProps {
  months: MonthlyStat[];
}

/**
 * Gráfica de barras de ingresos de los últimos 6 meses. Implementación propia
 * con flexbox (sin Recharts): el dataset son 6 puntos fijos, así que no
 * compensa arrastrar una librería de gráficos de cientos de KB al APK.
 */
export function RevenueChart({ months }: RevenueChartProps) {
  const currency = useConfigStore((s) => s.config.currency);
  const max = Math.max(...months.map((m) => m.revenue), 0);

  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
      <h3 className="mb-3 text-[13px] font-bold text-text">Ingresos — últimos 6 meses</h3>

      {max === 0 ? (
        <div className="flex h-[180px] items-center justify-center text-[13px] text-text-3">
          Aún no hay ingresos registrados
        </div>
      ) : (
        <div className="flex h-[180px] gap-2">
          {months.map((m) => {
            const pct = (m.revenue / max) * 100;
            return (
              <div key={m.monthKey} className="flex flex-1 flex-col items-center">
                <span className="mb-1 h-3.5 text-[10px] font-bold tabular-nums text-text-2">
                  {m.revenue > 0 ? formatCurrency(m.revenue, currency) : ''}
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-glam bg-rose"
                    // min 3% para que un mes con ingresos bajos no se vea como cero.
                    style={{ height: `${m.revenue > 0 ? Math.max(pct, 3) : 0}%` }}
                  />
                </div>
                <span className="mt-1 text-[11px] font-semibold text-text-3">{m.monthLabel}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
