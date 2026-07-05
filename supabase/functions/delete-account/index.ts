// Edge Function: borra la cuenta del usuario y TODOS sus datos.
//
// Obligatorio para publicar en Google Play (política de borrado de cuenta) y
// por RGPD (derecho de supresión). El borrado de auth.users requiere la
// service_role (por eso es una función y no un delete desde la app); el
// ON DELETE CASCADE del esquema arrastra clientas/servicios/citas/bloqueos/
// config/suscripción.
//
// Antes de borrar, si hay una suscripción de Stripe activa se cancela (best
// effort: si Stripe no está configurado o falla, el borrado sigue adelante;
// mejor una suscripción huérfana visible en el panel de Stripe que una cuenta
// que no se puede borrar).
//
// Desplegar CON verificación de JWT (la app llama autenticada):
//   supabase functions deploy delete-account
//
// Secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (los inyecta Supabase) y,
// si hay billing, STRIPE_SECRET_KEY.

import Stripe from 'npm:stripe';
import { createClient } from 'npm:@supabase/supabase-js';
import { cors, json } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Solo el propio usuario puede borrar SU cuenta: se identifica por su JWT.
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: { user }, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !user) return json({ error: 'No autenticado' }, 401);

    // Cancelar la suscripción de Stripe si existe (best effort).
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
    if (stripeKey) {
      try {
        const { data: sub } = await admin
          .from('subscriptions')
          .select('stripe_subscription_id')
          .eq('user_id', user.id)
          .maybeSingle();
        const subId = sub?.stripe_subscription_id as string | null;
        if (subId) {
          const stripe = new Stripe(stripeKey);
          await stripe.subscriptions.cancel(subId);
        }
      } catch (e) {
        console.error('[delete-account] No se pudo cancelar en Stripe (se sigue con el borrado):', e);
      }
    }

    // Borrar la cuenta: el cascade de la BBDD elimina todos sus datos.
    const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
    if (delErr) {
      console.error('[delete-account] Error borrando usuario:', delErr.message);
      return json({ error: 'No se pudo borrar la cuenta' }, 500);
    }

    return json({ deleted: true });
  } catch (e) {
    console.error('[delete-account]', e);
    return json({ error: 'Error inesperado' }, 500);
  }
});
