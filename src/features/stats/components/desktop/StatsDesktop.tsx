import type { ReactNode } from 'react';
import { IconTrendingUp, IconTrendingDown } from '@tabler/icons-react';
import { TopList, RevenueChart, RevenueExportCard } from '..';
import { PageHeader } from '@/components/layout';
import { useConfigStore } from '@/store/useConfigStore';
import { formatCurrency } from '@/utils/formatters';
import type { useStatsData } from '../../hooks/useStatsData';

type StatsData = ReturnType<typeof useStatsData>;

function KpiTile({
  label,
  value,
  valueClass = 'text-text',
  sub,
  badge,
  children,
}: {
  label: string;
  value: string | number;
  valueClass?: string;
  sub?: string;
  badge?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-text-3">{label}</div>
        {badge}
      </div>
      <div className={['mt-1.5 font-display text-[24px] font-bold leading-tight', valueClass].join(' ')}>{value}</div>
      {sub && <div className="mt-1 truncate text-[12px] text-text-3">{sub}</div>}
      {children}
    </div>
  );
}

/**
 * Ingresos en escritorio: fila de KPIs alineados, gráfico a ancho completo,
 * listas top lado a lado y el export de gestoría al pie. Mismos datos y
 * componentes que el móvil; solo cambia la composición.
 */
export function StatsDesktop(data: StatsData) {
  const currency = useConfigStore((s) => s.config.currency);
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

  const { currentRevenue, currentCount, previousRevenue, previousLabel, percentChange } = monthComparison;
  const positive = percentChange !== null && percentChange >= 0;
  const toHours = (minutes: number) => {
    const h = minutes / 60;
    return Number.isInteger(h) ? `${h}` : h.toFixed(1).replace('.', ',');
  };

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
      <PageHeader title="Ingresos" subtitle="Evolución del negocio, ocupación y export para tu gestoría" />

      <div className="flex flex-col gap-4 px-5">
        <div className="grid grid-cols-4 gap-4">
          <KpiTile
            label="Este mes"
            value={formatCurrency(currentRevenue, currency)}
            sub={`vs ${formatCurrency(previousRevenue, currency)} ${previousLabel} · ${currentCount} cita${currentCount !== 1 ? 's' : ''}`}
            badge={
              percentChange !== null ? (
                <span
                  className={[
                    'flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold',
                    positive ? 'bg-green-dim text-green' : 'bg-red-dim text-red',
                  ].join(' ')}
                >
                  {positive ? <IconTrendingUp size={13} /> : <IconTrendingDown size={13} />}
                  {positive ? '+' : ''}
                  {Math.round(percentChange)}%
                </span>
              ) : undefined
            }
          />
          <KpiTile
            label="Ocupación este mes"
            value={occupancyPct !== null ? `${occupancyPct}%` : '—'}
            valueClass="text-rose"
            sub={
              occupancyPct !== null
                ? `${toHours(occupancyBookedMinutes)} h reservadas de ${toHours(occupancyAvailableMinutes)} h`
                : 'Sin horario laboral configurado'
            }
          >
            {occupancyPct !== null && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-3">
                <div className="h-full rounded-full bg-rose" style={{ width: `${occupancyPct}%` }} />
              </div>
            )}
          </KpiTile>
          <KpiTile label="Canceladas" value={cancelledCount} valueClass="text-red" sub="Total histórico" />
          <KpiTile label="No shows" value={noshowCount} valueClass="text-text-2" sub="Total histórico" />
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
