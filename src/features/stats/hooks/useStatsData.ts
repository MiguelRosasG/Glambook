import { useMemo } from 'react';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useConfigStore } from '@/store/useConfigStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { dateToStr } from '@/utils/dateUtils';

export interface MonthlyStat {
  monthKey: string; // YYYY-MM
  monthLabel: string; // "Ene", "Feb"...
  revenue: number;
  count: number;
}

export interface ServiceStat {
  serviceId: string;
  name: string;
  color: string;
  count: number;
  revenue: number;
}

export interface ClientStat {
  clientId: string;
  name: string;
  color: string;
  revenue: number;
}

export interface EmployeeStat {
  employeeId: string;
  name: string;
  color: string;
  count: number;
  revenue: number;
}

export interface MonthComparison {
  currentRevenue: number;
  currentCount: number;
  previousRevenue: number;
  /** Etiqueta del mes anterior, p.ej. "may 26". */
  previousLabel: string;
  /** Variación porcentual vs mes anterior. null si el mes anterior fue 0 (no se puede calcular %). */
  percentChange: number | null;
}

/** Periodo seleccionable en la cabecera de Ingresos. */
export type StatsPeriod = 'month' | 'year' | 'all';

/** Agregado de ingresos de un periodo (mes / año / histórico). */
export interface PeriodAgg {
  key: StatsPeriod;
  label: string;
  /** Ingresos de citas completadas del periodo. */
  revenue: number;
  /** Nº de citas completadas del periodo. */
  count: number;
  /** Ingreso medio por cita completada (0 si no hay ninguna). */
  avgTicket: number;
  /** Dinero perdido por no-shows del periodo (citas marcadas como noshow). */
  lostRevenue: number;
}

const MONTH_NAMES_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/**
 * Hook que agrega todos los datos de la pantalla de Estadísticas: ingresos
 * y nº de citas de los últimos 6 meses, top servicios y top clientes por
 * ingresos. Solo se cuentan las citas con estado 'completed' para los
 * ingresos, igual que en la lógica original (Data.getStats()).
 */
export function useStatsData() {
  const appointments = useAppointmentsStore((s) => s.appointments);
  const clients = useClientsStore((s) => s.clients);
  const services = useServicesStore((s) => s.services);
  const employees = useEmployeesStore((s) => s.employees);
  const workingHours = useConfigStore((s) => s.config.workingHours);
  const { totalOpenMinutes } = useWorkingHours();

  return useMemo(() => {
    const now = new Date();

    // Últimos 6 meses, terminando en el actual
    const months: MonthlyStat[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = dateToStr(d).slice(0, 7);
      const monthAppts = appointments.filter((a) => a.date.startsWith(monthKey) && a.status === 'completed');
      months.push({
        monthKey,
        monthLabel: MONTH_NAMES_ES[d.getMonth()],
        revenue: monthAppts.reduce((sum, a) => sum + (a.price || 0), 0),
        count: monthAppts.length,
      });
    }

    // Comparativa este mes vs el anterior (los dos últimos del array de 6).
    const current = months[months.length - 1];
    const previous = months[months.length - 2];
    const previousLabel = `${previous.monthLabel.toLowerCase()} ${previous.monthKey.slice(2, 4)}`;
    const percentChange =
      previous.revenue > 0 ? ((current.revenue - previous.revenue) / previous.revenue) * 100 : null;
    const monthComparison: MonthComparison = {
      currentRevenue: current.revenue,
      currentCount: current.count,
      previousRevenue: previous.revenue,
      previousLabel,
      percentChange,
    };

    const completedAppointments = appointments.filter((a) => a.status === 'completed');

    // Top servicios
    const serviceMap = new Map<string, { count: number; revenue: number }>();
    completedAppointments.forEach((a) => {
      const entry = serviceMap.get(a.serviceId) ?? { count: 0, revenue: 0 };
      entry.count += 1;
      entry.revenue += a.price || 0;
      serviceMap.set(a.serviceId, entry);
    });
    const topServices: ServiceStat[] = Array.from(serviceMap.entries())
      .map(([serviceId, data]) => {
        const service = services.find((s) => s.id === serviceId);
        return { serviceId, name: service?.name ?? 'Servicio eliminado', color: service?.color ?? '#c9687a', ...data };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top clientes por ingresos
    const clientMap = new Map<string, number>();
    completedAppointments.forEach((a) => {
      clientMap.set(a.clientId, (clientMap.get(a.clientId) ?? 0) + (a.price || 0));
    });
    const topClients: ClientStat[] = Array.from(clientMap.entries())
      .map(([clientId, revenue]) => {
        const client = clients.find((c) => c.id === clientId);
        return { clientId, name: client?.name ?? 'Cliente eliminado', color: client?.color ?? '#c9687a', revenue };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Ingresos por profesional (mes en curso), para comisiones y reparto.
    // Solo si el negocio tiene equipo; las citas sin asignar se agrupan aparte.
    const monthKeyNow = dateToStr(now).slice(0, 7);
    const employeeMap = new Map<string, { count: number; revenue: number }>();
    if (employees.length > 0) {
      completedAppointments
        .filter((a) => a.date.startsWith(monthKeyNow))
        .forEach((a) => {
          const key = a.employeeId ?? '';
          const entry = employeeMap.get(key) ?? { count: 0, revenue: 0 };
          entry.count += 1;
          entry.revenue += a.price || 0;
          employeeMap.set(key, entry);
        });
    }
    const employeeStats: EmployeeStat[] = Array.from(employeeMap.entries())
      .map(([employeeId, data]) => {
        if (!employeeId) {
          return { employeeId: '', name: 'Sin asignar', color: '#9ca3af', ...data };
        }
        const employee = employees.find((e) => e.id === employeeId);
        return {
          employeeId,
          name: employee?.name ?? 'Profesional eliminada',
          color: employee?.color ?? '#9ca3af',
          ...data,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;
    const noshowCount = appointments.filter((a) => a.status === 'noshow').length;

    // Agregados por periodo (mes / año / histórico) para el selector de la
    // cabecera: ingresos, nº de citas, ticket medio y dinero perdido por no-shows.
    const yearPrefix = String(now.getFullYear());
    const monthPrefix = dateToStr(now).slice(0, 7);
    function aggregate(key: StatsPeriod, label: string, inPeriod: (date: string) => boolean): PeriodAgg {
      let revenue = 0;
      let count = 0;
      let lostRevenue = 0;
      for (const a of appointments) {
        if (!a.date || !inPeriod(a.date)) continue;
        if (a.status === 'completed') {
          revenue += a.price || 0;
          count += 1;
        } else if (a.status === 'noshow') {
          lostRevenue += a.price || 0;
        }
      }
      return { key, label, revenue, count, avgTicket: count ? revenue / count : 0, lostRevenue };
    }
    const periods: Record<StatsPeriod, PeriodAgg> = {
      month: aggregate('month', 'Este mes', (d) => d.startsWith(monthPrefix)),
      year: aggregate('year', 'Este año', (d) => d.startsWith(yearPrefix)),
      all: aggregate('all', 'Histórico', () => true),
    };

    // Previsto: dinero de las citas de este mes que aún no se han cobrado
    // (confirmadas o pendientes, no completadas). Lo que "va a entrar".
    const expectedThisMonth = appointments
      .filter((a) => a.date.startsWith(monthPrefix) && (a.status === 'confirmed' || a.status === 'pending'))
      .reduce((sum, a) => sum + (a.price || 0), 0);

    // Ocupación del mes en curso: minutos reservados / minutos abiertos según el
    // horario laboral. Minutos abiertos = suma de la jornada de cada día del mes.
    const occMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    let availableMinutes = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      availableMinutes += totalOpenMinutes(`${occMonthPrefix}-${String(d).padStart(2, '0')}`);
    }
    const bookedMinutes = appointments
      .filter(
        (a) =>
          a.date.startsWith(occMonthPrefix) &&
          (a.status === 'confirmed' || a.status === 'pending' || a.status === 'completed'),
      )
      .reduce((sum, a) => sum + (a.duration || 60), 0);
    const occupancyPct = availableMinutes > 0 ? Math.min(100, Math.round((bookedMinutes / availableMinutes) * 100)) : null;

    return {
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
      occupancyBookedMinutes: bookedMinutes,
      occupancyAvailableMinutes: availableMinutes,
    };
    // totalOpenMinutes se recrea en cada render; dependemos de workingHours (estable).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, clients, services, employees, workingHours]);
}
