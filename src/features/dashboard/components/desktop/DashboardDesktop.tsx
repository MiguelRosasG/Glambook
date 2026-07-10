import {
  NextAppointmentBanner,
  StatsCards,
  TodayMoneyCard,
  TodayAlerts,
  FreeSlotsBanner,
  TodayAppointmentsList,
  BookingRequestsCard,
} from '..';
import { PageHeader, todayLongLabel } from '@/components/layout';
import type { Appointment } from '@/types';

interface DashboardDesktopProps {
  greeting: string;
  greetingEmoji: string;
  onSelectAppointment: (appointment: Appointment) => void;
}

/**
 * Inicio en escritorio: cabecera con el saludo y dos columnas. A la izquierda
 * lo operativo (próxima cita + citas de hoy); a la derecha el resumen del día
 * (previsto, mini-stats, avisos y huecos). Reutiliza las mismas secciones que
 * el móvil, solo cambia la composición.
 */
export function DashboardDesktop({ greeting, greetingEmoji, onSelectAppointment }: DashboardDesktopProps) {
  return (
    <div className="flex flex-col gap-4 pb-6 pt-4">
      <PageHeader title={`${greeting} ${greetingEmoji}`} subtitle={todayLongLabel()} />

      {/* Solicitudes a ancho completo arriba: es lo más urgente del día. */}
      <BookingRequestsCard />

      {/* Hero a ancho completo. */}
      <NextAppointmentBanner onSelect={onSelectAppointment} />

      {/* Fila de KPIs: Previsto hoy (verde) · Citas hoy · Esta semana · Huecos. */}
      <div className="grid grid-cols-[1.4fr_1fr_1fr_1.8fr] items-stretch gap-4 px-5">
        <TodayMoneyCard />
        <StatsCards />
        <FreeSlotsBanner bare />
      </div>

      <div className="px-5 pt-1">
        <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-wide text-text-3">Citas de hoy</h3>
      </div>
      <TodayAppointmentsList onSelectAppointment={onSelectAppointment} />

      <TodayAlerts />
    </div>
  );
}
