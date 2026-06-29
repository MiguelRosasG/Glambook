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

  return (
    <div className="px-5">
      <div className="flex items-center justify-between rounded-glam-lg border border-border bg-bg-2 p-4">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-text-3">Previsto hoy</div>
          <div className="mt-1 font-display text-[26px] font-bold leading-none text-text">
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
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-glam bg-green-dim text-green">
          <IconCoins size={22} />
        </div>
      </div>
    </div>
  );
}
