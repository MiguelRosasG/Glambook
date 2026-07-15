import { useState } from 'react';
import { TopList, PeriodSelector, IncomeHero, StatCard, RevenueChart, RevenueExportCard, type HeroComparison } from '..';
import { PageHeader } from '@/components/layout';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';
import type { StatsPeriod, useStatsData } from '../../hooks/useStatsData';

type StatsData = ReturnType<typeof useStatsData>;

function toHours(minutes: number): string {
  const h = minutes / 60;
  return Number.isInteger(h) ? `${h}` : h.toFixed(1).replace('.', ',');
}

/**
 * Ingresos en escritorio: cabecera con selector de periodo, titular en degradado,
 * fila de KPIs, gráfico a ancho completo, listas top lado a lado y el export de
 * gestoría. Mismos datos y componentes que el móvil; solo cambia la composición.
 */
export function StatsDesktop(data: StatsData) {
  const currency = useConfigStore((s) => s.config.currency);
  const [period, setPeriod] = useState<StatsPeriod>('month');
  const {
    months,
    monthComparison,
    periods,
    expectedThisMonth,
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

  const topLists = [
    employeeStats.length > 0 && (
      <TopList
        key="equipo"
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
    ),
    <TopList
      key="servicios"
      title="Top servicios"
      emptyText="Aún no hay citas completadas"
      items={topServices.map((s) => ({
        id: s.serviceId,
        name: s.name,
        color: s.color,
        valueLabel: `${s.count} citas`,
        rawValue: s.count,
      }))}
    />,
    <TopList
      key="clientes"
      title="Top clientes"
      emptyText="Aún no hay citas completadas"
      items={topClients.map((c) => ({
        id: c.clientId,
        name: c.name,
        color: c.color,
        valueLabel: formatCurrency(c.revenue, currency),
        rawValue: c.revenue,
      }))}
    />,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-4 pb-6 pt-4">
      <PageHeader
        title="Ingresos"
        subtitle="Evolución del negocio, ocupación y export para tu gestoría"
        actions={<PeriodSelector value={period} onChange={setPeriod} />}
      />

      <div className="flex flex-col gap-4 px-5">
        <IncomeHero agg={agg} currency={currency} comparison={comparison} />

        <div className="grid grid-cols-4 gap-4">
          <StatCard
            label="Previsto este mes"
            value={formatCurrency(expectedThisMonth, currency)}
            valueClass="text-blue"
            sub="Pendiente de cobro"
          />
          <StatCard
            label="Ocupación este mes"
            value={occupancyPct !== null ? `${occupancyPct}%` : '—'}
            valueClass="text-rose"
            sub={
              occupancyPct !== null
                ? `${toHours(occupancyBookedMinutes)} h de ${toHours(occupancyAvailableMinutes)} h`
                : 'Sin horario laboral configurado'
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

        <div className={['grid items-start gap-4', topLists.length === 3 ? 'grid-cols-3' : 'grid-cols-2'].join(' ')}>
          {topLists}
        </div>

        <RevenueExportCard />
      </div>
    </div>
  );
}
