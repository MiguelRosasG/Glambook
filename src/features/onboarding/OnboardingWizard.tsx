import { useState } from 'react';
import { IconSparkles, IconPlus, IconX, IconCheck, IconArrowLeft } from '@tabler/icons-react';
import { Button, Input, NumberField, AppLogo } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { useServicesStore } from '@/store/useServicesStore';
import { dataKeys } from '@/config/storageKeys';
import { PALETTE_COLORS } from '@/utils/formatters';

interface OnboardingWizardProps {
  /** Se llama al terminar o saltar: cierra el asistente. */
  onDone: () => void;
}

interface DraftService {
  name: string;
  price: number;
  duration: number;
}

type Step = 'welcome' | 'business' | 'services' | 'done';

/**
 * Asistente de primer uso. Deja la agenda lista en un minuto: nombre del negocio
 * y unos servicios, para que el usuario no aterrice en un Inicio vacío (lo que
 * mata la conversión del trial). Solo se muestra en el primer arranque (sin
 * servicios y sin haberlo completado ya); ver el gate en App.tsx.
 *
 * No guarda nada hasta el final: al terminar (o saltar) vuelca lo introducido a
 * los stores y marca el onboarding como hecho. Saltar desde la bienvenida no
 * guarda nada (no hay nada que guardar).
 */
export default function OnboardingWizard({ onDone }: OnboardingWizardProps) {
  const [step, setStep] = useState<Step>('welcome');
  const currency = useConfigStore((s) => s.config.currency);

  const [businessName, setBusinessName] = useState('');
  const [services, setServices] = useState<DraftService[]>([]);

  // Fila de "añadir servicio" en curso.
  const [sName, setSName] = useState('');
  const [sPrice, setSPrice] = useState(0);
  const [sDuration, setSDuration] = useState(60);

  function addService() {
    if (!sName.trim()) return;
    setServices((list) => [...list, { name: sName.trim(), price: sPrice, duration: sDuration }]);
    setSName('');
    setSPrice(0);
    setSDuration(60);
  }

  function removeService(idx: number) {
    setServices((list) => list.filter((_, i) => i !== idx));
  }

  /** Vuelca lo introducido a los stores y cierra. */
  function finish() {
    const bn = businessName.trim();
    if (bn) useConfigStore.getState().updateConfig({ businessName: bn });
    services.forEach((s, i) =>
      useServicesStore.getState().addService({
        name: s.name,
        price: s.price,
        duration: s.duration,
        color: PALETTE_COLORS[i % PALETTE_COLORS.length],
        active: true,
      }),
    );
    try {
      localStorage.setItem(dataKeys.onboardingDone(), '1');
    } catch {
      // Si localStorage falla, al menos cerramos el asistente en esta sesión.
    }
    onDone();
  }

  return (
    <div
      className="fixed inset-0 z-[1000] overflow-y-auto bg-bg"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="mx-auto flex min-h-full w-full max-w-[420px] flex-col px-7 py-10">
        {step === 'welcome' && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <AppLogo size={68} />
            <h1 className="mt-5 text-[24px] font-extrabold tracking-tight text-text">Te damos la bienvenida</h1>
            <p className="mt-2.5 text-[14px] leading-relaxed text-text-3">
              Vamos a dejar tu agenda lista en un minuto. Solo dos pasos y podrás empezar a crear citas.
            </p>
            <div className="mt-9 w-full">
              <Button variant="primary" block onClick={() => setStep('business')}>
                Empezar
              </Button>
              <button
                type="button"
                onClick={finish}
                className="mt-3 w-full text-center text-[13px] text-text-3 transition-colors hover:text-text"
              >
                Omitir por ahora
              </button>
            </div>
          </div>
        )}

        {step === 'business' && (
          <div className="flex flex-1 flex-col">
            <StepHeader step={1} onBack={() => setStep('welcome')} />
            <h2 className="text-[21px] font-extrabold tracking-tight text-text">¿Cómo se llama tu negocio?</h2>
            <p className="mt-1.5 text-[13.5px] text-text-3">Aparecerá en la cabecera de la app. Podrás cambiarlo luego.</p>

            <div className="mt-6">
              <Input
                label="Nombre del negocio"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Ej. Estudio Bella"
                autoFocus
              />
            </div>

            <div className="mt-auto pt-8">
              <Button variant="primary" block onClick={() => setStep('services')}>
                Continuar
              </Button>
            </div>
          </div>
        )}

        {step === 'services' && (
          <div className="flex flex-1 flex-col">
            <StepHeader step={2} onBack={() => setStep('business')} />
            <h2 className="text-[21px] font-extrabold tracking-tight text-text">Tus servicios</h2>
            <p className="mt-1.5 text-[13.5px] text-text-3">
              Añade los que ofreces (corte, manicura...). Podrás añadir más o editarlos cuando quieras.
            </p>

            {/* Servicios ya añadidos */}
            {services.length > 0 && (
              <div className="mt-5 flex flex-col gap-2">
                {services.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-glam-lg border border-border bg-bg-2 px-3.5 py-2.5 shadow-glam"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-bold text-text">{s.name}</div>
                      <div className="text-[12px] text-text-3">
                        {s.duration} min · {s.price}
                        {currency}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeService(idx)}
                      aria-label={`Quitar ${s.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-3 transition-colors hover:bg-bg-3 hover:text-red"
                    >
                      <IconX size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Fila de alta */}
            <div className="mt-5 rounded-glam-lg border border-border bg-bg-2 p-3.5 shadow-glam">
              <Input label="Servicio" value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Ej. Corte de pelo" />
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Duración (min)" value={sDuration} onChange={setSDuration} />
                <NumberField label={`Precio (${currency})`} value={sPrice} onChange={setSPrice} decimal />
              </div>
              <Button variant="ghost" block onClick={addService} disabled={!sName.trim()} className="mt-1 gap-1.5">
                <IconPlus size={17} /> Añadir servicio
              </Button>
            </div>

            <div className="mt-auto pt-8">
              <Button variant="primary" block onClick={() => setStep('done')}>
                {services.length > 0 ? 'Continuar' : 'Continuar sin servicios'}
              </Button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-dim text-green">
              <IconCheck size={34} stroke={2.5} />
            </div>
            <h1 className="mt-5 text-[24px] font-extrabold tracking-tight text-text">¡Todo listo!</h1>
            <p className="mt-2.5 text-[14px] leading-relaxed text-text-3">
              {services.length > 0
                ? `Tu agenda está preparada con ${services.length} servicio${services.length !== 1 ? 's' : ''}. Ya puedes crear tu primera cita.`
                : 'Ya puedes empezar. Añade tus servicios cuando quieras desde Ajustes.'}
            </p>
            <div className="mt-9 flex w-full items-center justify-center gap-2 text-rose">
              <IconSparkles size={18} />
              <span className="text-[13px] font-bold">Bienvenida a Glambook</span>
            </div>
            <div className="mt-6 w-full">
              <Button variant="primary" block onClick={finish}>
                Empezar a usar Glambook
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Cabecera de paso: botón volver + indicador "Paso N de 2". */
function StepHeader({ step, onBack }: { step: number; onBack: () => void }) {
  return (
    <div className="mb-7 flex items-center justify-between">
      <button
        type="button"
        onClick={onBack}
        aria-label="Volver"
        className="flex h-9 w-9 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-bg-3"
      >
        <IconArrowLeft size={20} />
      </button>
      <span className="text-[12px] font-bold uppercase tracking-wide text-text-3">Paso {step} de 2</span>
    </div>
  );
}
