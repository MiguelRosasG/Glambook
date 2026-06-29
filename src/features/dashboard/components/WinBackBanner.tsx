import { useNavigate } from 'react-router-dom';
import { IconHeartHandshake, IconBrandWhatsapp } from '@tabler/icons-react';
import { useDashboardData, type ClientToRecover } from '../hooks/useDashboardData';
import { CollapsibleAlert } from './CollapsibleAlert';
import { Avatar } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { buildWhatsAppUrl, buildWinBackMessage } from '@/utils/whatsapp';

/**
 * Fila de alerta con las clientas que llevan más tiempo del habitual sin
 * volver. Permite escribirles un mensaje de "win-back" por WhatsApp de un
 * toque, o abrir su ficha.
 */
export function WinBackBanner() {
  const { toRecover } = useDashboardData();
  const winbackTemplate = useConfigStore((s) => s.config.messageTemplates.winback);
  const navigate = useNavigate();

  if (toRecover.length === 0) return null;

  const n = toRecover.length;
  const names = toRecover.map((c) => c.name.split(' ')[0]).join(' · ');

  function writeWinBack(client: ClientToRecover) {
    const msg = buildWinBackMessage({ clientName: client.name }, winbackTemplate);
    window.open(buildWhatsAppUrl(client.phone, msg), '_blank');
  }

  return (
    <CollapsibleAlert
      icon={<IconHeartHandshake size={17} />}
      iconClass="bg-purple-dim text-purple"
      title={`${n} clienta${n !== 1 ? 's' : ''} por recuperar`}
      subtitle={names}
    >
      <div className="flex flex-col gap-1">
        {toRecover.map((c) => (
          <div key={c.clientId} className="flex items-center gap-2.5 rounded-glam p-2">
            <button
              onClick={() => navigate(`/clientes/${c.clientId}`)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <Avatar name={c.name} color={c.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-text">{c.name}</div>
                <div className="truncate text-[11px] text-text-3">
                  hace {c.weeksSince} sem
                  {c.interval ? ` · suele venir cada ${c.interval}` : ' sin venir'}
                </div>
              </div>
            </button>
            {c.phone ? (
              <button
                onClick={() => writeWinBack(c)}
                className="flex shrink-0 items-center gap-1 rounded-glam bg-green-dim px-2.5 py-1.5 text-[11px] font-bold text-green transition-colors active:bg-green/10"
              >
                <IconBrandWhatsapp size={13} /> Escribir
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
