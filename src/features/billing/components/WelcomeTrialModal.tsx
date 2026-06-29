import { useState } from 'react';
import { createPortal } from 'react-dom';
import { IconSparkles, IconCheck } from '@tabler/icons-react';
import { Button } from '@/components/ui';
import { featureFlags } from '@/config/featureFlags';
import { dataKeys } from '@/config/storageKeys';
import { useBillingStore, selectTrialDaysLeft } from '@/store/useBillingStore';
import { startCheckout } from '@/services/billingService';
import { toast } from '@/store/useToastStore';

/**
 * Modal de bienvenida que explica el trial. Sale UNA VEZ, la primera vez que un
 * usuario en periodo de prueba entra en la app (se recuerda en localStorage por
 * usuario). Comunica: tienes X días gratis y, al terminar, te suscribes por
 * 9,99 EUR/mes. Solo con `billingEnabled`.
 */
export function WelcomeTrialModal() {
  const status = useBillingStore((s) => s.status);
  const subStatus = useBillingStore((s) => s.subscription?.status ?? null);
  const daysLeft = useBillingStore(selectTrialDaysLeft);

  // ¿Ya lo vio este usuario? (clave de localStorage scopeada por usuario.)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(dataKeys.welcomeSeen()) === '1';
    } catch {
      return false;
    }
  });
  const [busy, setBusy] = useState(false);

  const show =
    featureFlags.billingEnabled &&
    status === 'ready' &&
    subStatus === 'trialing' &&
    daysLeft > 0 &&
    !dismissed;

  if (!show) return null;

  function markSeen() {
    try {
      localStorage.setItem(dataKeys.welcomeSeen(), '1');
    } catch {
      // Si localStorage falla, al menos se oculta en esta sesión.
    }
    setDismissed(true);
  }

  async function handleSubscribe() {
    if (busy) return;
    setBusy(true);
    try {
      markSeen();
      await startCheckout();
    } catch (e) {
      console.warn('[WelcomeTrialModal] No se pudo abrir el pago:', e);
      toast('No se pudo abrir el pago. Inténtalo de nuevo.', 'error');
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 px-6">
      <div className="w-full max-w-[360px] rounded-glam-xl bg-bg-2 p-7 shadow-glam-lg">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-dim text-rose">
            <IconSparkles size={28} stroke={1.75} />
          </div>
          <h2 className="mt-4 text-[20px] font-extrabold tracking-tight text-text">
            ¡Bienvenida a Glambook!
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-text-3">
            Tienes <span className="font-bold text-text">{daysLeft} días de prueba gratis</span> con
            todo incluido. Cuando termine, sigue por <span className="font-bold text-text">9,99 EUR/mes</span>.
          </p>
        </div>

        <ul className="mt-5 flex flex-col gap-2.5">
          {[
            'Agenda, clientas y servicios sin límites',
            'Sin comisiones por cita',
            'Cancela cuando quieras',
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5 text-[13px] text-text-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-dim text-green">
                <IconCheck size={13} stroke={2.5} />
              </span>
              {item}
            </li>
          ))}
        </ul>

        <Button variant="primary" block onClick={markSeen} className="mt-6">
          Empezar mi prueba gratis
        </Button>
        <button
          type="button"
          onClick={handleSubscribe}
          disabled={busy}
          className="mt-3 w-full text-center text-[13px] text-text-3 transition-colors hover:text-text disabled:opacity-50"
        >
          {busy ? 'Un momento…' : 'Suscribirme ahora'}
        </button>
      </div>
    </div>,
    document.body,
  );
}
