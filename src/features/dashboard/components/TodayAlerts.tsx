import { useDashboardData } from '../hooks/useDashboardData';
import { TomorrowReminders } from './TomorrowReminders';
import { RescheduleBanner } from './RescheduleBanner';
import { BirthdayBanner } from './BirthdayBanner';
import { WinBackBanner } from './WinBackBanner';

/**
 * Bloque "Avisos" del Inicio: agrupa todas las alertas (recordatorios de
 * mañana, citas por reagendar, cumpleaños y clientas por recuperar) en una
 * sola tarjeta con separadores, en lugar de cuatro cajas sueltas que generaban
 * un muro de scroll. Muestra el total de cosas que requieren atención y se
 * oculta por completo cuando no hay ninguna.
 */
export function TodayAlerts() {
  const { tomorrowAppointments, toReschedule, birthdaysThisWeek, toRecover } = useDashboardData();

  const tomorrowActive = tomorrowAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'pending',
  ).length;
  const total = tomorrowActive + toReschedule.length + birthdaysThisWeek.length + toRecover.length;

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
        <BirthdayBanner />
        <WinBackBanner />
      </div>
    </div>
  );
}
