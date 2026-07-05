// Edge Function: abre el portal de cliente de Stripe (gestionar/cancelar la
// suscripción, actualizar tarjeta, ver facturas). La app llama con su JWT;
// buscamos su Customer y creamos una sesión de portal. Devolvemos la URL.
//
// Secrets: STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.

import Stripe from 'npm:stripe';
import { createClient } from 'npm:@supabase/supabase-js';
import { cors, json, safeReturnUrl } from '../_shared/cors.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: { user }, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !user) return json({ error: 'No autenticado' }, 401);

    const { returnTo, native } = await req.json().catch(() => ({ returnTo: '', native: false }));
    // Stripe exige https también en el portal: en nativo, página puente -> deep
    // link; en web, returnTo validado contra el Origin (evita open redirect).
    const returnUrl = native
      ? `${Deno.env.get('SUPABASE_URL') ?? ''}/functions/v1/billing-return`
      : safeReturnUrl(returnTo, req.headers.get('origin'));

    const { data: sub } = await admin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle();

    const customerId = sub?.stripe_customer_id as string | null;
    if (!customerId) return json({ error: 'Sin cliente de Stripe' }, 400);

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return json({ url: session.url });
  } catch (e) {
    console.error('[billing-portal]', e);
    return json({ error: String(e) }, 500);
  }
});
