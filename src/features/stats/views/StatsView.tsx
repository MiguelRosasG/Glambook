import { useState } from 'react';
import { useStatsData, type StatsPeriod } from '../hooks/useStatsData';
import {
  TopList,
  PeriodSelector,
  IncomeHero,
  StatCard,
  RevenueChart,
  RevenueExportCard,
  type HeroComparison,
} from '../components';
import { StatsDesktop } from '../components/desktop/StatsDesktop';
import { useIsDesktop } from '@/hooks';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';

/** Convierte minutos a horas legibles: "12 h" o "12,5 h". */
function toHours(minutes: number): string {
  const h = minutes / 60;
  return Number.isInteger(h) ? `${h}` : h.toFixed(1).replace('.', ',');
}

/** Vista de Ingresos: titular por periodo, KPIs, evolución, top y export de gestoría. */
export default function StatsView() {
  const data = useStatsData();
  const isDesktop = useIsDesktop();
  const currency = useConfigStore((s) => s.config.currency);
  const [period, setPeriod] = useState<StatsPeriod>('month');

  if (isDesktop) return <StatsDesktop {...data} />;

  const {
    periods,
    monthComparison,
    expectedThisMonth,
    months,
    topServices,
    topClients,
    employeeStats,
    cancelledCount,
    noshowCount,
    occupancyPct,
    occupancyBookedMinutes,
    occupancyAvailableMinutes,
  } = data;

  const agg = periods[period];
  const comparison: HeroComparison | null =
    period === 'month'
      ? {
          percentChange: monthComparison.percentChange,
          previousLabel: monthComparison.previousLabel,
          previousRevenue: monthComparison.previousRevenue,
        }
      : null;

  return (
    <div className="flex flex-col gap-4 px-5 pb-6 pt-4">
      <div className="flex justify-center">
        <PeriodSelector value={period} onChange={setPeriod} />
      </div>

      <IncomeHero agg={agg} currency={currency} comparison={comparison} />

      <div className="grid grid-cols-2 gap-2.5">
        <StatCard
          label="Previsto este mes"
          value={formatCurrency(expectedThisMonth, currency)}
          valueClass="text-blue"
          sub="Pendiente de cobro"
        />
        <StatCard
          label="Ocupación mes"
          value={occupancyPct !== null ? `${occupancyPct}%` : '—'}
          valueClass="text-rose"
          sub={
            occupancyPct !== null
              ? `${toHours(occupancyBookedMinutes)} h de ${toHours(occupancyAvailableMinutes)} h`
              : 'Sin horario configurado'
          }
        >
          {occupancyPct !== null && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-3">
              <div className="h-full rounded-full bg-rose" style={{ width: `${occupancyPct}%` }} />
            </div>
          )}
        </StatCard>
        <StatCard
          label="Perdido por no-shows"
          value={formatCurrency(agg.lostRevenue, currency)}
          valueClass="text-red"
          sub={`${noshowCount} no-show${noshowCount !== 1 ? 's' : ''} en total`}
        />
        <StatCard label="Canceladas" value={cancelledCount} valueClass="text-text-2" sub="Total histórico" />
      </div>

      <RevenueChart months={months} />

      {/* Solo negocios con equipo: ingresos del mes por profesional (comisiones). */}
      {employeeStats.length > 0 && (
        <TopList
          title="Ingresos del mes por profesional"
          emptyText="Aún no hay citas completadas este mes"
          items={employeeStats.map((e) => ({
            id: e.employeeId || 'unassigned',
            name: e.name,
            color: e.color,
            valueLabel: `${formatCurrency(e.revenue, currency)} · ${e.count} cita${e.count !== 1 ? 's' : ''}`,
            rawValue: e.revenue,
          }))}
        />
      )}

      <TopList
        title="Top servicios"
        emptyText="Aún no hay citas completadas"
        items={topServices.map((s) => ({
          id: s.serviceId,
          name: s.name,
          color: s.color,
          valueLabel: `${s.count} citas`,
          rawValue: s.count,
        }))}
      />

      <TopList
        title="Top clientes"
        emptyText="Aún no hay citas completadas"
        items={topClients.map((c) => ({
          id: c.clientId,
          name: c.name,
          color: c.color,
          valueLabel: formatCurrency(c.revenue, currency),
          rawValue: c.revenue,
        }))}
      />

      <RevenueExportCard />
    </div>
  );
}
