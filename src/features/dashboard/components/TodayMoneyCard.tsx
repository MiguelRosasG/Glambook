import { IconCoins } from '@tabler/icons-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';

/**
 * Tarjeta destacada del Inicio con el dinero previsto para hoy: lo que vas a
 * ingresar, cuántas citas y cuántas siguen sin confirmar. Es el dato que una
 * autónoma quiere ver al abrir la app.
 */
export function TodayMoneyCard() {
  const { todayRevenue, todayActiveCount, todayPendingCount } = useDashboardData();
  const currency = useConfigStore((s) => s.config.currency);

  // Pieza destacada del bento (la coloca DashboardView ocupando las 2 columnas).
  // Tinte verde muy sutil + sombra suave para darle peso sin romper el minimalismo.
  return (
    <div className="flex h-full items-center justify-between overflow-hidden rounded-glam-lg border border-green/25 bg-gradient-to-br from-green-dim to-green-dim/40 p-4 shadow-glam">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-green/80">Previsto hoy</div>
        <div className="mt-1 font-display text-[30px] font-bold leading-none text-green">
          {formatCurrency(todayRevenue, currency)}
        </div>
        <div className="mt-1.5 text-[12px] text-text-3">
          {todayActiveCount === 0 ? (
            'Sin citas hoy'
          ) : (
            <>
              {todayActiveCount} cita{todayActiveCount !== 1 ? 's' : ''}
              {todayPendingCount > 0 && (
                <span className="font-semibold text-amber"> · {todayPendingCount} sin confirmar</span>
              )}
            </>
          )}
        </div>
      </div>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-glam bg-green-dim text-green">
        <IconCoins size={22} />
      </div>
    </div>
  );
}
