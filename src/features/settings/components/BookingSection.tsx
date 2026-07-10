import { IconWorld, IconCopy, IconLink } from '@tabler/icons-react';
import { SettingsSection } from './SettingsSection';
import { SettingsGroup } from './SettingsGroup';
import { SettingsRow } from './SettingsRow';
import { useConfigStore } from '@/store/useConfigStore';
import { toast } from '@/store/useToastStore';

/** "salón maría & co" -> "salon-maria-co" */
function slugify(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // fuera acentos
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'mi-negocio'
  );
}

/** Sufijo corto aleatorio para que el slug sea único sin pedir nada a la dueña. */
function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}

/**
 * Ajustes → Reserva online: interruptor del enlace público de reservas y
 * copia del enlace. El slug se genera UNA vez al activar (nombre del negocio
 * + sufijo aleatorio) y no cambia aunque se desactive/reactive, para que un
 * enlace ya publicado en Instagram no se rompa.
 */
export function BookingSection() {
  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);

  const bookingUrl = config.bookingSlug ? `${window.location.origin}/reserva/${config.bookingSlug}` : '';

  function handleToggle() {
    if (config.bookingEnabled) {
      updateConfig({ bookingEnabled: false });
      return;
    }
    const bookingSlug = config.bookingSlug || `${slugify(config.businessName)}-${randomSuffix()}`;
    updateConfig({ bookingEnabled: true, bookingSlug });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      toast('Enlace copiado. Pégalo en tu Instagram o WhatsApp 💅', 'success');
    } catch {
      toast('No se pudo copiar. Mantén pulsado el enlace para copiarlo.', 'error');
    }
  }

  return (
    <SettingsSection title="Reserva online">
      <SettingsGroup>
        <SettingsRow
          icon={<IconWorld size={19} />}
          iconColor="#e0714c"
          title="Reservas por enlace"
          subtitle="Tus clientas piden cita solas; tú confirmas cada una"
          onClick={handleToggle}
          trailing={
            <span
              className={[
                'h-5 w-9 shrink-0 rounded-full transition-colors',
                config.bookingEnabled ? 'bg-rose' : 'bg-bg-4',
              ].join(' ')}
            >
              <span
                className={[
                  'block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform',
                  config.bookingEnabled ? 'translate-x-4.5' : 'translate-x-0.5',
                ].join(' ')}
              />
            </span>
          }
        />
        {config.bookingEnabled && bookingUrl && (
          <SettingsRow
            icon={<IconLink size={19} />}
            iconColor="#5a7eb8"
            title="Tu enlace de reservas"
            subtitle={bookingUrl}
            onClick={handleCopy}
            trailing={<IconCopy size={18} className="shrink-0 text-text-3" />}
          />
        )}
      </SettingsGroup>
    </SettingsSection>
  );
}
