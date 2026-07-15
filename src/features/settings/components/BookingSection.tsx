import { IconWorld, IconCopy, IconLink } from '@tabler/icons-react';
import { SettingsSection } from './SettingsSection';
import { SettingsGroup } from './SettingsGroup';
import { SettingsRow } from './SettingsRow';
import { SelectMenu } from '@/components/ui';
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

const NOTICE_OPTIONS = [
  { value: '0', label: 'Sin límite' },
  { value: '1', label: '1 hora antes' },
  { value: '2', label: '2 horas antes' },
  { value: '4', label: '4 horas antes' },
  { value: '12', label: '12 horas antes' },
  { value: '24', label: '1 día antes' },
  { value: '48', label: '2 días antes' },
];
const DAYS_OPTIONS = [
  { value: '7', label: '1 semana' },
  { value: '14', label: '2 semanas' },
  { value: '30', label: '1 mes' },
  { value: '60', label: '2 meses' },
  { value: '90', label: '3 meses' },
];
const STEP_OPTIONS = [
  { value: '0', label: 'Según el servicio' },
  { value: '10', label: 'Cada 10 min' },
  { value: '15', label: 'Cada 15 min' },
  { value: '20', label: 'Cada 20 min' },
  { value: '30', label: 'Cada 30 min' },
  { value: '60', label: 'Cada hora' },
];
const LIMIT_OPTIONS = [
  { value: '0', label: 'Sin límite' },
  { value: '2', label: 'Hasta 2 h antes' },
  { value: '4', label: 'Hasta 4 h antes' },
  { value: '12', label: 'Hasta 12 h antes' },
  { value: '24', label: 'Hasta 1 día antes' },
  { value: '48', label: 'Hasta 2 días antes' },
];

/**
 * Ajustes → Reserva online: interruptor del enlace público, copia del enlace y
 * las reglas (antelación, días vista, granularidad, notas y auto-gestión del
 * cliente). El slug se genera UNA vez al activar y no cambia, para que un enlace
 * ya publicado en Instagram no se rompa.
 */
export function BookingSection() {
  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);

  const base = config.publicBaseUrl?.trim() ? config.publicBaseUrl.trim().replace(/\/+$/, '') : window.location.origin;
  const bookingUrl = config.bookingSlug ? `${base}/reserva/${config.bookingSlug}` : '';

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
    <>
      <SettingsSection title="Reserva online">
        <SettingsGroup>
          <SettingsRow
            icon={<IconWorld size={19} />}
            iconColor="#e0714c"
            title="Reservas por enlace"
            subtitle="Tus clientas piden cita solas; tú confirmas cada una"
            onClick={handleToggle}
            trailing={<Toggle on={config.bookingEnabled} />}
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

      {config.bookingEnabled && (
        <SettingsSection title="Reglas de reserva">
          <div className="flex flex-col gap-3 rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
            <div>
              <label className="mb-1 block text-[14px] font-semibold text-text">Dirección de tu web</label>
              <input
                value={config.publicBaseUrl}
                onChange={(e) => updateConfig({ publicBaseUrl: e.target.value })}
                placeholder="https://mireserva.com"
                inputMode="url"
                autoCapitalize="none"
                className="w-full rounded-glam border-[1.5px] border-border-2 bg-bg-3 px-3 py-2 text-[14px] text-text placeholder:text-text-3 focus:border-rose focus:bg-bg-2 focus:outline-none"
              />
              <p className="mt-1 text-[12px] text-text-3">
                Opcional. Necesaria para que los enlaces de reserva y de gestión funcionen desde el móvil. Déjala
                vacía si aún no tienes web.
              </p>
            </div>
            <RuleSelect
              label="Antelación mínima"
              hint="Cuánto antes deben pedir la cita"
              value={String(config.bookingMinNoticeHours)}
              options={NOTICE_OPTIONS}
              onChange={(v) => updateConfig({ bookingMinNoticeHours: Number(v) })}
            />
            <RuleSelect
              label="Se puede reservar hasta"
              hint="Hasta cuántos días vista"
              value={String(config.bookingMaxDaysAhead)}
              options={DAYS_OPTIONS}
              onChange={(v) => updateConfig({ bookingMaxDaysAhead: Number(v) })}
            />
            <RuleSelect
              label="Huecos"
              hint="Cada cuánto empieza una cita"
              value={String(config.bookingSlotStep)}
              options={STEP_OPTIONS}
              onChange={(v) => updateConfig({ bookingSlotStep: Number(v) })}
            />
            <RuleToggle
              label="Pedir una nota al cliente"
              hint="Un campo opcional en el formulario"
              on={config.bookingShowNotes}
              onToggle={() => updateConfig({ bookingShowNotes: !config.bookingShowNotes })}
            />
          </div>
        </SettingsSection>
      )}

      {config.bookingEnabled && (
        <SettingsSection title="El cliente gestiona su cita">
          <div className="flex flex-col gap-3 rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
            <p className="text-[12px] text-text-3">
              Desde el enlace de su confirmación, el cliente puede cancelar o cambiar la cita sin llamarte.
            </p>
            <RuleToggle
              label="Permitir cancelar"
              on={config.bookingAllowCancel}
              onToggle={() => updateConfig({ bookingAllowCancel: !config.bookingAllowCancel })}
            />
            <RuleToggle
              label="Permitir reagendar"
              on={config.bookingAllowReschedule}
              onToggle={() => updateConfig({ bookingAllowReschedule: !config.bookingAllowReschedule })}
            />
            {(config.bookingAllowCancel || config.bookingAllowReschedule) && (
              <RuleSelect
                label="Límite"
                hint="Hasta cuándo puede hacerlo"
                value={String(config.bookingCancelLimitHours)}
                options={LIMIT_OPTIONS}
                onChange={(v) => updateConfig({ bookingCancelLimitHours: Number(v) })}
              />
            )}
          </div>
        </SettingsSection>
      )}
    </>
  );
}

function RuleSelect({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[14px] font-semibold text-text">{label}</div>
        {hint && <div className="mt-0.5 text-[12px] text-text-3">{hint}</div>}
      </div>
      <SelectMenu size="sm" className="mb-0 w-40 shrink-0" value={value} onChange={onChange} options={options} />
    </div>
  );
}

function RuleToggle({ label, hint, on, onToggle }: { label: string; hint?: string; on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} className="flex items-center justify-between gap-3 text-left">
      <div className="min-w-0">
        <div className="text-[14px] font-semibold text-text">{label}</div>
        {hint && <div className="mt-0.5 text-[12px] text-text-3">{hint}</div>}
      </div>
      <Toggle on={on} />
    </button>
  );
}

/** Interruptor tipo píldora reutilizado en esta sección. */
function Toggle({ on }: { on: boolean }) {
  return (
    <span className={['h-5 w-9 shrink-0 rounded-full transition-colors', on ? 'bg-rose' : 'bg-bg-4'].join(' ')}>
      <span
        className={[
          'block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform',
          on ? 'translate-x-4.5' : 'translate-x-0.5',
        ].join(' ')}
      />
    </span>
  );
}
