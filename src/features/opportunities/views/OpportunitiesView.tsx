import { IconSparkles } from '@tabler/icons-react';
import { useSlotFills } from '../hooks/useSlotFills';
import { SlotFillCard } from '../components/SlotFillCard';
import { useDashboardData } from '@/features/dashboard/hooks/useDashboardData';
import { WinBackBanner, BirthdayBanner, FreeSlotsBanner } from '@/features/dashboard/components';
import { useDayTimeline } from '@/features/agenda/hooks/useDayTimeline';
import { EmptyState } from '@/components/ui';
import { PageHeader } from '@/components/layout';
import { useIsDesktop } from '@/hooks';
import { todayStr } from '@/utils/dateUtils';

/**
 * Pantalla "Oportunidades": el centro para ganar dinero de lo que ya tienes.
 * Reúne recuperar clientes, cumpleaños, huecos libres de hoy y "cubre
 * cancelaciones". El trabajo lo hace la app (detecta y redacta); la dueña solo
 * revisa y envía por WhatsApp.
 */
export default function OpportunitiesView() {
  const slotFills = useSlotFills();
  const { toRecover, birthdaysThisWeek } = useDashboardData();
  const { entries, isDayOpen } = useDayTimeline(todayStr());
  const isDesktop = useIsDesktop();

  const hasFreeToday = isDayOpen && entries.some((e) => e.type === 'free');
  const hasRecoverOrBirthday = toRecover.length > 0 || birthdaysThisWeek.length > 0;
  const isEmpty = !hasRecoverOrBirthday && !hasFreeToday && slotFills.length === 0;

  return (
    <div className="flex flex-col gap-5 pb-6 pt-4">
      {/* En móvil el título va en la cabecera del AppShell (con flecha de volver);
          aquí solo se pinta en escritorio, que no tiene esa cabecera. */}
      {isDesktop && (
        <PageHeader title="Oportunidades" subtitle="Llena huecos y recupera clientes. Tú revisas y envías." />
      )}

      {isEmpty && (
        <EmptyState
          icon={<IconSparkles size={32} />}
          title="Nada pendiente ahora"
          description="Cuando toque recuperar a alguien, haya cumpleaños o se libere un hueco, aparecerá aquí."
        />
      )}

      {hasRecoverOrBirthday && (
        <div className="px-5">
          <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-wide text-text-3">Recuperar y recordar</h3>
          <div className="divide-y divide-border overflow-hidden rounded-glam border border-border bg-bg-2">
            <BirthdayBanner />
            <WinBackBanner />
          </div>
        </div>
      )}

      <FreeSlotsBanner />

      {slotFills.length > 0 && (
        <div className="flex flex-col gap-3 px-5">
          <h3 className="text-[13px] font-bold uppercase tracking-wide text-text-3">Cubre cancelaciones</h3>
          {slotFills.map((slot) => (
            <SlotFillCard key={slot.appointmentId} slot={slot} />
          ))}
        </div>
      )}
    </div>
  );
}
