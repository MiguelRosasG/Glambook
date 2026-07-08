import { useStatsData } from '../hooks/useStatsData';
import { TopList, CancellationStats, MonthComparisonCard, OccupancyCard, RevenueChart, RevenueExportCard } from '../components';
import { StatsDesktop } from '../components/desktop/StatsDesktop';
import { useIsDesktop } from '@/hooks';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';

/** Vista de Estadísticas: ingresos de 6 meses, top servicios, top clientes y cancelaciones. */
export default function StatsView() {
  const data = useStatsData();
  const {
    months,
    monthComparison,
    topServices,
    topClients,
    employeeStats,
    cancelledCount,
    noshowCount,
    occupancyPct,
    occupancyBookedMinutes,
    occupancyAvailableMinutes,
  } = data;
  const currency = useConfigStore((s) => s.config.currency);
  const isDesktop = useIsDesktop();

  if (isDesktop) return <StatsDesktop {...data} />;

  return (
    <div className="flex flex-col gap-4 px-5 pb-6 pt-4">
      <MonthComparisonCard comparison={monthComparison} />

      <OccupancyCard
        pct={occupancyPct}
        bookedMinutes={occupancyBookedMinutes}
        availableMinutes={occupancyAvailableMinutes}
      />

      <RevenueChart months={months} />

      <CancellationStats cancelledCount={cancelledCount} noshowCount={noshowCount} />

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
