// Edge Function: webhook de Stripe. ES LA FUENTE DE VERDAD del estado de pago.
// Stripe llama aquí ante cada cambio (pago, renovación, fallo, cancelación) y
// nosotros actualizamos la fila de `subscriptions`. La app solo LEE ese estado.
//
// IMPORTANTE: desplegar SIN verificación de JWT (Stripe no manda un JWT de
// Supabase; la autenticidad se comprueba con la firma de Stripe):
//   supabase functions deploy stripe-webhook --no-verify-jwt
//
// Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET (whsec_...),
//          SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.

import Stripe from 'npm:stripe';
import { createClient } from 'npm:@supabase/supabase-js';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');
const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';
// Web Crypto (asíncrono): obligatorio en Deno para verificar la firma.
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

/** Traduce el estado de Stripe al nuestro (trialing|active|past_due|canceled). */
function mapStatus(s: string): string {
  if (s === 'active' || s === 'trialing') return 'active';
  if (s === 'past_due' || s === 'unpaid') return 'past_due';
  return 'canceled'; // canceled, incomplete, incomplete_expired, paused
}

/**
 * Vuelca el estado de una suscripción de Stripe a nuestra tabla (por customer).
 *
 * IMPORTANTE: los eventos de Stripe pueden llegar FUERA DE ORDEN (p. ej. un
 * `updated` viejo después de uno nuevo). Por eso no se confía en el snapshot
 * que trae el evento: se re-consulta a Stripe el estado ACTUAL de la
 * suscripción y se escribe ese. Así el último write siempre es el estado real.
 */
async function syncFromSubscription(sub: Stripe.Subscription): Promise<void> {
  let fresh = sub;
  try {
    fresh = await stripe.subscriptions.retrieve(sub.id);
  } catch (e) {
    // Si ya no existe en Stripe (borrada), el snapshot del evento es lo que hay.
    console.warn('[stripe-webhook] no se pudo re-consultar, se usa el snapshot del evento:', e);
  }
  const customerId = typeof fresh.customer === 'string' ? fresh.customer : fresh.customer.id;
  const periodEnd = fresh.current_period_end
    ? new Date(fresh.current_period_end * 1000).toISOString()
    : null;
  const { error } = await admin
    .from('subscriptions')
    .update({
      status: mapStatus(fresh.status),
      plan: fresh.items.data[0]?.price?.id ?? null,
      current_period_end: periodEnd,
      stripe_subscription_id: fresh.id,
      updated_at: new Date().toISOString(),
    })
    .eq('stripe_customer_id', customerId);
  if (error) console.error('[stripe-webhook] update error:', error.message);
}

Deno.serve(async (req) => {
  const sig = req.headers.get('stripe-signature');
  if (!sig) return new Response('Falta firma', { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      sig,
      webhookSecret,
      undefined,
      cryptoProvider,
    );
  } catch (e) {
    console.error('[stripe-webhook] firma inválida:', e);
    return new Response('Firma inválida', { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id;
        const customerId = typeof session.customer === 'string' ? session.customer : null;
        // Asegura el vínculo user -> customer (por si el Customer es nuevo).
        // upsert (no update): si la fila no existiera (trigger de alta fallido),
        // un update sería un no-op y el usuario pagaría sin quedar activo.
        if (userId && customerId) {
          const { error: linkErr } = await admin
            .from('subscriptions')
            .upsert(
              { user_id: userId, stripe_customer_id: customerId, updated_at: new Date().toISOString() },
              { onConflict: 'user_id' },
            );
          if (linkErr) console.error('[stripe-webhook] error vinculando customer:', linkErr.message);
        }
        if (session.subscription) {
          const subId =
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          await syncFromSubscription(sub);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        await syncFromSubscription(event.data.object as Stripe.Subscription);
        break;
      }
      default:
        // Otros eventos: ignorados a propósito.
        break;
    }
  } catch (e) {
    console.error('[stripe-webhook] error procesando evento:', e);
    return new Response('Error', { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
