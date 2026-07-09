import { useState, useEffect, useRef } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import {
  NextAppointmentBanner,
  StatsCards,
  TodayMoneyCard,
  TodayAlerts,
  FreeSlotsBanner,
  TodayAppointmentsList,
  BookingRequestsCard,
} from '../components';
import {
  AppointmentFormDrawer,
  AppointmentDetailDrawer,
  RepeatAppointmentDrawer,
} from '@/features/appointments/components';
import { DashboardDesktop } from '../components/desktop/DashboardDesktop';
import { useIsDesktop } from '@/hooks';
import { useFabStore } from '@/store/useFabStore';
import { useUIStore } from '@/store/useUIStore';
import { todayStr } from '@/utils/dateUtils';
import type { Appointment } from '@/types';

/**
 * Vista principal del Dashboard (pantalla de Inicio). Composición pura de
 * componentes para las secciones informativas, más formulario y modal de
 * detalle de cita.
 */
export default function DashboardView() {
  const { greeting, greetingEmoji } = useDashboardData();
  const setSelectedDate = useUIStore((s) => s.setSelectedDate);
  const isDesktop = useIsDesktop();

  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);

  const fabTrigger = useFabStore((s) => s.trigger);
  const lastFabTrigger = useRef(fabTrigger);
  useEffect(() => {
    if (fabTrigger !== lastFabTrigger.current) {
      lastFabTrigger.current = fabTrigger;
      setSelectedDate(todayStr());
      setSelectedAppointment(null);
      setFormOpen(true);
    }
  }, [fabTrigger, setSelectedDate]);

  function handleSelectAppointment(appointment: Appointment) {
    setSelectedAppointment(appointment);
    setDetailOpen(true);
  }

  function handleEdit(appointment: Appointment) {
    setSelectedAppointment(appointment);
    setDetailOpen(false);
    setFormOpen(true);
  }

  function handleRepeat(appointment: Appointment) {
    setSelectedAppointment(appointment);
    setDetailOpen(false);
    setRepeatOpen(true);
  }

  return (
    <div className={isDesktop ? undefined : 'flex flex-col gap-4 pb-6 pt-4'}>
      {isDesktop ? (
        <DashboardDesktop greeting={greeting} greetingEmoji={greetingEmoji} onSelectAppointment={handleSelectAppointment} />
      ) : (
        <>
          <div className="px-5">
            <h2 className="font-display text-[22px] font-bold text-text">{greeting} {greetingEmoji}</h2>
          </div>

          <NextAppointmentBanner onSelect={handleSelectAppointment} />

          {/* Solicitudes de reserva pendientes de confirmar (se auto-oculta si no hay). */}
          <BookingRequestsCard />

          {/* Bento: "Previsto hoy" ocupa las 2 columnas como pieza destacada, y debajo
              las dos mini-stats. Un único bloque cohesionado en vez de cajas apiladas. */}
          <div className="grid grid-cols-2 gap-3 px-5">
            <div className="col-span-2">
              <TodayMoneyCard />
            </div>
            <StatsCards />
          </div>

          {/* Todas las alertas agrupadas en un solo bloque "Avisos" para no apilar cajas. */}
          <TodayAlerts />
          <FreeSlotsBanner />

          <div className="px-5">
            <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-wide text-text-3">Citas de hoy</h3>
          </div>
          <TodayAppointmentsList onSelectAppointment={handleSelectAppointment} />
        </>
      )}

      <AppointmentFormDrawer
        key={selectedAppointment?.id ?? 'new'}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingAppointment={selectedAppointment}
        initialDate={todayStr()}
      />

      <AppointmentDetailDrawer
        open={detailOpen}
        appointment={selectedAppointment}
        onClose={() => setDetailOpen(false)}
        onEdit={handleEdit}
        onRepeat={handleRepeat}
      />

      <RepeatAppointmentDrawer
        open={repeatOpen}
        appointment={selectedAppointment}
        onClose={() => setRepeatOpen(false)}
      />
    </div>
  );
}
