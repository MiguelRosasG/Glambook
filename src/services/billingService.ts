import { supabase } from '@/config/supabaseClient';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

/**
 * Servicio de Suscripción/monetización.
 *
 * - `fetchSubscription`: lee la fila de suscripción del usuario (RLS limita a la
 *   propia). El cliente NUNCA escribe su estado: lo crea el trigger de trial y lo
 *   actualiza la Edge Function de Stripe (service_role). Ver
 *   docs/migrations/002_billing.sql.
 * - `startCheckout` / `openBillingPortal`: invocan Edge Functions de Supabase que
 *   hablan con Stripe (la clave secreta de Stripe vive en el servidor, nunca en la
 *   app). Devuelven una URL que abrimos en el navegador del sistema; la fuente de
 *   verdad del estado es el webhook de Stripe, no la vuelta del navegador.
 */

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';

export interface Subscription {
  status: SubscriptionStatus;
  plan: string | null;
  trialEnd: string | null; // ISO timestamptz
  currentPeriodEnd: string | null; // ISO timestamptz
}

interface SubscriptionRow {
  status: SubscriptionStatus;
  plan: string | null;
  trial_end: string | null;
  current_period_end: string | null;
}

/** Lee la suscripción del usuario actual. `null` si aún no existe fila. */
export async function fetchSubscription(): Promise<Subscription | null> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('status, plan, trial_end, current_period_end')
    .maybeSingle();
  if (error) throw new Error(`[billing] select error: ${error.message}`);
  const row = data as SubscriptionRow | null;
  if (!row) return null;
  return {
    status: row.status,
    plan: row.plan,
    trialEnd: row.trial_end,
    currentPeriodEnd: row.current_period_end,
  };
}

/**
 * ¿Esta suscripción da acceso a la app ahora mismo?
 * - active: pagada al día.
 * - trialing: dentro del periodo de prueba (trial_end en el futuro).
 * El resto (trial caducado, past_due, canceled) bloquea.
 */
export function hasAccess(sub: Subscription | null): boolean {
  if (!sub) return false;
  if (sub.status === 'active') return true;
  if (sub.status === 'trialing' && sub.trialEnd) {
    return new Date(sub.trialEnd).getTime() > Date.now();
  }
  return false;
}

/** Días que quedan de prueba (0 si no aplica o ya caducó). */
export function trialDaysLeft(sub: Subscription | null): number {
  if (!sub || sub.status !== 'trialing' || !sub.trialEnd) return 0;
  const ms = new Date(sub.trialEnd).getTime() - Date.now();
  return ms > 0 ? Math.ceil(ms / 86_400_000) : 0;
}

/** Abre una URL devuelta por Stripe (navegador del sistema en nativo, redirect en web). */
async function openExternal(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url });
  } else {
    window.location.href = url;
  }
}

/**
 * Inicia el Checkout de Stripe para suscribirse. La Edge Function `create-checkout`
 * crea la sesión y devuelve la URL de pago. Tras pagar, Stripe vuelve por deep
 * link (nativo) o al origen (web); el estado real lo fija el webhook.
 */
export async function startCheckout(): Promise<void> {
  const native = Capacitor.isNativePlatform();
  // En nativo la URL de retorno la decide la función (página puente https). En
  // web mandamos el origin. Stripe no admite esquemas personalizados como URL.
  const { data, error } = await supabase.functions.invoke('create-checkout', {
    body: { native, returnTo: native ? '' : window.location.origin },
  });
  if (error) throw new Error(`[billing] checkout error: ${error.message}`);
  const url = (data as { url?: string } | null)?.url;
  if (!url) throw new Error('[billing] checkout: respuesta sin URL');
  await openExternal(url);
}

/**
 * Abre el portal de cliente de Stripe (gestionar/cancelar suscripción, ver
 * facturas). La Edge Function `billing-portal` devuelve la URL.
 */
export async function openBillingPortal(): Promise<void> {
  const native = Capacitor.isNativePlatform();
  const { data, error } = await supabase.functions.invoke('billing-portal', {
    body: { native, returnTo: native ? '' : window.location.origin },
  });
  if (error) throw new Error(`[billing] portal error: ${error.message}`);
  const url = (data as { url?: string } | null)?.url;
  if (!url) throw new Error('[billing] portal: respuesta sin URL');
  await openExternal(url);
}
