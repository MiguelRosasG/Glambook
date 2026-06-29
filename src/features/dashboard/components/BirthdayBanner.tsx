import { useNavigate } from 'react-router-dom';
import { IconCake, IconBrandWhatsapp } from '@tabler/icons-react';
import { useDashboardData, type BirthdayEntry } from '../hooks/useDashboardData';
import { CollapsibleAlert } from './CollapsibleAlert';
import { Avatar } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { buildWhatsAppUrl, buildBirthdayMessage } from '@/utils/whatsapp';

/** Fila de alerta con las clientas que cumplen años en los próximos 7 días. */
export function BirthdayBanner() {
  const { birthdaysThisWeek } = useDashboardData();
  const birthdayTemplate = useConfigStore((s) => s.config.messageTemplates.birthday);
  const navigate = useNavigate();

  if (birthdaysThisWeek.length === 0) return null;

  const n = birthdaysThisWeek.length;
  const names = birthdaysThisWeek.map((b) => `${b.name.split(' ')[0]} ${b.when}`).join(' · ');

  function congratulate(b: BirthdayEntry) {
    const msg = buildBirthdayMessage({ clientName: b.name }, birthdayTemplate);
    window.open(buildWhatsAppUrl(b.phone, msg), '_blank');
  }

  return (
    <CollapsibleAlert
      icon={<IconCake size={17} />}
      iconClass="bg-rose-dim text-rose"
      title={`${n} cumpleaños esta semana`}
      subtitle={names}
    >
      <div className="flex flex-col gap-1">
        {birthdaysThisWeek.map((b) => (
          <div key={b.clientId} className="flex items-center gap-2.5 rounded-glam p-2">
            <button
              onClick={() => navigate(`/clientes/${b.clientId}`)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <Avatar name={b.name} color={b.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-text">{b.name}</div>
                <div className="truncate text-[11px] text-text-3">Cumple {b.when} 🎂</div>
              </div>
            </button>
            {b.phone ? (
              <button
                onClick={() => congratulate(b)}
                className="flex shrink-0 items-center gap-1 rounded-glam bg-green-dim px-2.5 py-1.5 text-[11px] font-bold text-green transition-colors active:bg-green/10"
              >
                <IconBrandWhatsapp size={13} /> Felicitar
              </button>
            ) : (
              <span className="shrink-0 text-[11px] text-text-3">Sin teléfono</span>
            )}
          </div>
        ))}
      </div>
    </CollapsibleAlert>
  );
}
