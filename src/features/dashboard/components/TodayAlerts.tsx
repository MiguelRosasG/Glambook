import { useDashboardData } from '../hooks/useDashboardData';
import { TomorrowReminders } from './TomorrowReminders';
import { RescheduleBanner } from './RescheduleBanner';

/**
 * Bloque "Avisos" del Inicio: SOLO lo operativo del día (recordatorios de mañana
 * y citas por reagendar). Lo de crecer (recuperar clientes, cumpleaños, huecos y
 * cubre-cancelaciones) vive en la pantalla Oportunidades, para no duplicarlo.
 * Se oculta por completo cuando no hay nada.
 */
export function TodayAlerts() {
  const { tomorrowAppointments, toReschedule } = useDashboardData();

  const tomorrowActive = tomorrowAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'pending',
  ).length;
  const total = tomorrowActive + toReschedule.length;

  if (total === 0) return null;

  return (
    <div className="px-5">
      <div className="mb-2.5 flex items-center gap-2">
        <h3 className="text-[13px] font-bold uppercase tracking-wide text-text-3">Avisos</h3>
        <span className="rounded-full bg-rose-dim px-2 py-0.5 text-[11px] font-bold text-rose">{total}</span>
      </div>
      {/* Cada alerta se auto-oculta si está vacía; divide-y solo separa las que sí se pintan. */}
      <div className="divide-y divide-border overflow-hidden rounded-glam border border-border bg-bg-2">
        <TomorrowReminders />
        <RescheduleBanner />
      </div>
    </div>
  );
}
