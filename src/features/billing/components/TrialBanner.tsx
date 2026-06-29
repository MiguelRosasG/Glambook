import { useState } from 'react';
import { IconSparkles, IconAlertTriangle, IconX } from '@tabler/icons-react';
import { featureFlags } from '@/config/featureFlags';
import { useBillingStore, selectTrialDaysLeft } from '@/store/useBillingStore';
import { startCheckout } from '@/services/billingService';
import { toast } from '@/store/useToastStore';

/** A partir de cuántos días restantes el aviso se vuelve "urgente" (rojo). */
const URGENT_DAYS = 3;
/** Clave de sesión para recordar que el usuario cerró el banner (vuelve al recargar). */
const DISMISS_KEY = 'nn_trial_banner_dismissed';

/**
 * Barra fina bajo el Header que comunica el trial: días restantes + botón para
 * suscribirse en cualquier momento (no hace falta esperar a que caduque). Cuando
 * quedan pocos días se vuelve urgente (rojo) y deja de poder cerrarse. Mientras no
 * es urgente, se puede descartar (con la X); reaparece al recargar la app. Solo
 * durante el trial (con `billingEnabled`); si hay suscripción activa, no aparece.
 */
export function TrialBanner() {
  const status = useBillingStore((s) => s.status);
  const subStatus = useBillingStore((s) => s.subscription?.status ?? null);
  const daysLeft = useBillingStore(selectTrialDaysLeft);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Solo en trial vigente. (Activa, caducado o sin datos: nada que mostrar aquí.)
  if (!featureFlags.billingEnabled) return null;
  if (status !== 'ready' || subStatus !== 'trialing' || daysLeft <= 0) return null;

  const urgent = daysLeft <= URGENT_DAYS;
  // Cuando es urgente se muestra siempre; si no, respeta que el usuario lo cerró.
  if (!urgent && dismissed) return null;

  const label =
    daysLeft === 1 ? 'Último día de prueba gratis' : `Te quedan ${daysLeft} días de prueba`;

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Si sessionStorage falla, al menos se oculta en esta vista.
    }
    setDismissed(true);
  }

  async function handleSubscribe() {
    if (busy) return;
    setBusy(true);
    try {
      await startCheckout();
    } catch (e) {
      console.warn('[TrialBanner] No se pudo abrir el pago:', e);
      toast('No se pudo abrir el pago. Inténtalo de nuevo.', 'error');
      setBusy(false);
    }
  }

  return (
    <div
      className={[
        'flex items-center gap-2.5 px-4 py-2',
        urgent ? 'bg-red/10 text-red' : 'bg-amber-dim text-amber',
      ].join(' ')}
    >
      {urgent ? <IconAlertTriangle size={16} /> : <IconSparkles size={16} />}
      <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold">{label}</span>
      <button
        type="button"
        onClick={handleSubscribe}
        disabled={busy}
        className={[
          'shrink-0 rounded-full px-3 py-1 text-[11.5px] font-bold text-white transition-opacity disabled:opacity-60',
          urgent ? 'bg-red' : 'bg-rose',
        ].join(' ')}
      >
        {busy ? 'Un momento…' : 'Suscribirme'}
      </button>
      {!urgent && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Cerrar aviso"
          className="shrink-0 text-amber/70 transition-colors hover:text-amber"
        >
          <IconX size={15} />
        </button>
      )}
    </div>
  );
}
