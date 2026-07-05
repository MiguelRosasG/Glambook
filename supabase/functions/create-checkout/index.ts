// Edge Function: crea una sesión de Checkout de Stripe para suscribirse.
//
// Flujo: la app (autenticada) llama aquí con su JWT. Identificamos al usuario,
// nos aseguramos de que tiene un Customer de Stripe (lo creamos y guardamos su id
// si no), y creamos una Checkout Session en modo suscripción. Devolvemos la URL
// de pago; la app la abre. El estado real de la suscripción lo fija el webhook.
//
// Secrets necesarios (supabase secrets set ...):
//   STRIPE_SECRET_KEY          clave secreta de Stripe (sk_test_... / sk_live_...)
//   STRIPE_PRICE_ID            id del precio recurrente (price_...) del plan
//   SUPABASE_URL               (lo inyecta Supabase)
//   SUPABASE_SERVICE_ROLE_KEY  (lo inyecta Supabase) para saltar RLS al guardar
//
// Deno + npm: Supabase Edge Functions resuelven los specifiers `npm:`.

import Stripe from 'npm:stripe';
import { createClient } from 'npm:@supabase/supabase-js';
import { cors, json, safeReturnUrl } from '../_shared/cors.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');
const priceId = Deno.env.get('STRIPE_PRICE_ID') ?? '';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Usuario a partir del JWT del header Authorization.
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: { user }, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !user) return json({ error: 'No autenticado' }, 401);

    const { returnTo, native } = await req.json().catch(() => ({ returnTo: '', native: false }));
    // Stripe exige https: en nativo volvemos a la página puente (que rebota al
    // deep link); en web, al origin de la app (returnTo validado contra Origin).
    const successUrl = native
      ? `${Deno.env.get('SUPABASE_URL') ?? ''}/functions/v1/billing-return`
      : safeReturnUrl(returnTo, req.headers.get('origin'));

    // ¿Ya tiene Customer de Stripe? Si no, lo creamos y lo guardamos.
    const { data: sub } = await admin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle();

    let customerId = sub?.stripe_customer_id as string | null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { user_id: user.id },
      });
      customerId = customer.id;
      // upsert (no update): si la fila de suscripción no existiera (p. ej. el
      // trigger de alta falló), un update sería un no-op silencioso y el pago
      // del usuario nunca se reflejaría. El upsert garantiza la fila.
      const { error: linkErr } = await admin
        .from('subscriptions')
        .upsert(
          { user_id: user.id, stripe_customer_id: customerId, updated_at: new Date().toISOString() },
          { onConflict: 'user_id' },
        );
      if (linkErr) console.error('[create-checkout] error guardando customer:', linkErr.message);
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      allow_promotion_codes: true,
      success_url: successUrl,
      cancel_url: successUrl,
    });

    return json({ url: session.url });
  } catch (e) {
    console.error('[create-checkout]', e);
    return json({ error: String(e) }, 500);
  }
});
