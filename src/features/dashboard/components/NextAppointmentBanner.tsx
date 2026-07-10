import { useDashboardData } from '../hooks/useDashboardData';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { dateLabel, minutesToHM } from '@/utils/dateUtils';
import type { Appointment } from '@/types';

interface NextAppointmentBannerProps {
  onSelect: (appointment: Appointment) => void;
}

/**
 * Banner destacado con la próxima cita (confirmada o pendiente): la más
 * cercana de hoy desde ahora en adelante, o del día futuro más próximo.
 * Se oculta por completo si no hay ninguna cita próxima.
 */
export function NextAppointmentBanner({ onSelect }: NextAppointmentBannerProps) {
  const { nextAppointment } = useDashboardData();
  const getClient = useClientsStore((s) => s.getClient);
  const getService = useServicesStore((s) => s.getService);

  if (!nextAppointment) return null;

  const client = getClient(nextAppointment.clientId);
  const service = getService(nextAppointment.serviceId);

  return (
    <div className="px-5">
      <button
        onClick={() => onSelect(nextAppointment)}
        className="relative w-full overflow-hidden rounded-glam-xl bg-gradient-to-br from-[#ef8a5d] via-rose to-[#c0552f] p-5 text-left text-white shadow-glam transition-transform active:scale-[0.99]"
      >
        {/* Círculos decorativos translúcidos (estética de la PWA original) */}
        <span className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute right-6 top-12 h-16 w-16 rounded-full bg-white/[0.06]" />

        <div className="relative">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/75">
            Próxima cita
          </div>
          <div className="mt-1 font-display text-[26px] font-bold leading-tight">
            {dateLabel(nextAppointment.date)} · {nextAppointment.time}
          </div>
          <div className="mt-2 truncate text-[15px] font-bold text-white">
            {client?.name ?? 'Cliente eliminado'}
          </div>
          <div className="mt-0.5 truncate text-[13px] text-white/80">
            {service?.name ?? '—'} · {minutesToHM(nextAppointment.duration)}
          </div>
        </div>
      </button>
    </div>
  );
}
