import { useState } from 'react';
import { IconRefresh, IconCheck } from '@tabler/icons-react';
import { Button } from '@/components/ui';
import { AppLogo } from '@/components/ui/AppLogo';
import { useBillingStore } from '@/store/useBillingStore';
import { useAuthStore } from '@/store/useAuthStore';
import { startCheckout, openBillingPortal } from '@/services/billingService';
import { toast } from '@/store/useToastStore';

/** Precio de entrada (ver docs/NEGOCIO_COSTES_PRECIOS.md). */
const PRICE_LABEL = '9,99 EUR/mes';

/** Lo que de verdad aporta Glambook (valor real, no relleno). */
const FEATURES = [
  'Agenda completa y recordatorios por WhatsApp de un toque',
  'Reserva online 24/7 con tu enlace; el cliente cancela o cambia su cita solo',
  'Oportunidades: recupera clientes y llena huecos (te escribimos el mensaje)',
  'Tus clientes clasificados solos: VIP, en riesgo, no-shows…',
  'Ingresos claros: ticket medio, ocupación y export para tu gestoría',
  'Equipo ilimitado, sin coste por profesional',
  'Funciona sin conexión y se sincroniza entre tu móvil y el ordenador',
];

/**
 * Pantalla de suscripción. Se muestra cuando el usuario está autenticado pero su
 * trial ha caducado o no tiene suscripción activa (ver el gate en App.tsx). Ofrece
 * suscribirse (Checkout de Stripe), gestionar una suscripción existente (portal) y
 * cerrar sesión. Solo aparece con el flag `billingEnabled`.
 */
export default function PaywallView() {
  const subscription = useBillingStore((s) => s.subscription);
  const refresh = useBillingStore((s) => s.refresh);
  const signOut = useAuthStore((s) => s.signOut);

  const [busy, setBusy] = useState(false);

  // Copia según por qué está bloqueado.
  const reason =
    subscription?.status === 'past_due'
      ? 'Tu último pago no se ha podido completar. Actualiza tu método de pago para seguir usando Glambook.'
      : subscription?.status === 'canceled'
        ? 'Tu suscripción está cancelada. Reactívala para volver a usar Glambook.'
        : 'Tu prueba gratuita ha terminado. Suscríbete para seguir usando Glambook.';

  // En past_due/canceled ya hay cliente en Stripe: el portal es el camino natural.
  const usePortal = subscription?.status === 'past_due' || subscription?.status === 'canceled';

  async function handleSubscribe() {
    if (busy) return;
    setBusy(true);
    try {
      if (usePortal) await openBillingPortal();
      else await startCheckout();
      // En web se redirige fuera; en nativo se abre el navegador. Al volver, el
      // usuario puede pulsar "Ya he pagado" para refrescar el estado.
    } catch (e) {
      console.warn('[PaywallView] No se pudo abrir el pago:', e);
      toast('No se pudo abrir el pago. Inténtalo de nuevo.', 'error');
      setBusy(false);
    }
  }

  async function handleRefresh() {
    if (busy) return;
    setBusy(true);
    try {
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-bg px-7 py-12">
      <div className="mx-auto w-full max-w-[340px]">
        <div className="mb-10 flex flex-col items-center text-center">
          <AppLogo />
          <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-text">Glambook</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-text-3">{reason}</p>
        </div>

        <div className="mb-5 rounded-glam-lg border border-border bg-bg-2 p-5">
          <p className="mb-3 text-[12px] font-bold uppercase tracking-wide text-text-2">Todo lo que tienes</p>
          <ul className="flex flex-col gap-2.5">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-dim text-green">
                  <IconCheck size={12} stroke={3} />
                </span>
                <span className="text-[13px] leading-snug text-text-2">{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-6 rounded-glam-lg border border-border bg-gradient-to-br from-rose-dim to-rose-dim/40 p-5 text-center">
          <p className="text-[12px] font-bold uppercase tracking-wide text-text-2">Plan</p>
          <p className="mt-1 text-[26px] font-extrabold text-text">{PRICE_LABEL}</p>
          <p className="mt-1 text-[12px] text-text-3">Sin comisiones por cita. Cancela cuando quieras.</p>
          <p className="mt-2.5 text-[12px] text-text-3">
            Tus clientas, citas y datos siguen a salvo en tu cuenta: al suscribirte lo recuperas todo tal
            como estaba.
          </p>
        </div>

        <Button type="button" variant="primary" block disabled={busy} onClick={handleSubscribe}>
          {busy ? 'Un momento…' : usePortal ? 'Gestionar suscripción' : 'Suscribirme'}
        </Button>

        <Button
          type="button"
          variant="ghost"
          block
          disabled={busy}
          onClick={handleRefresh}
          className="mt-3 gap-2"
        >
          <IconRefresh size={18} />
          Ya he pagado, actualizar
        </Button>

        <button
          type="button"
          onClick={() => void signOut()}
          disabled={busy}
          className="mt-6 w-full text-center text-[13px] text-text-3 transition-colors hover:text-text disabled:opacity-50"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
