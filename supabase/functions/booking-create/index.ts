// Edge Function PÚBLICA: crear una solicitud de reserva online.
//
// Sin JWT (la llama la página pública /reserva/<slug>, sin login):
//   supabase functions deploy booking-create --no-verify-jwt
//
// Flujo: valida formatos -> revalida que el hueco sigue libre (carrera entre
// dos clientas) -> casa la clienta por teléfono o crea su ficha -> crea la
// cita como PENDIENTE (la dueña confirma o rechaza; con el tiempo real le
// aparece sola en la agenda al momento).
//
// Anti-abuso sin cuentas: máximo 3 solicitudes pendientes futuras por
// teléfono y negocio; los formatos van acotados (y la BBDD tiene sus CHECKs
// del endurecimiento 004 como última línea).

import { createClient } from 'npm:@supabase/supabase-js';
import { cors, json } from '../_shared/cors.ts';
import { buildAgendas, fetchOccupation, findBusinessBySlug, firstFreeAgenda, timeToMinutes } from '../_shared/booking.ts';

/** Solo dígitos, para casar teléfonos escritos con espacios/guiones/prefijo. */
function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  // Con prefijo internacional, comparar por los últimos 9 (España): "34612345678" ~ "612345678".
  return digits.length > 9 ? digits.slice(-9) : digits;
}

const PALETTE = ['#c9687a', '#b8975a', '#5a9478', '#5a7eb8', '#7c6bb0', '#c4853a'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const body = await req.json().catch(() => ({}));
    const { slug, serviceId, employeeId, date, time, clientName, clientPhone, note } = body as Record<string, unknown>;

    // --- Validación de formatos (además de los CHECKs de la BBDD) ---
    const name = typeof clientName === 'string' ? clientName.trim().slice(0, 80) : '';
    const phone = typeof clientPhone === 'string' ? clientPhone.trim().slice(0, 20) : '';
    const clientNote = typeof note === 'string' ? note.trim().replace(/\s+/g, ' ').slice(0, 140) : '';
    const phoneDigits = normalizePhone(phone);
    if (name.length < 2) return json({ error: 'Escribe tu nombre' }, 400);
    if (phoneDigits.length < 6) return json({ error: 'Ese teléfono no parece válido' }, 400);
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'Fecha no válida' }, 400);
    if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return json({ error: 'Hora no válida' }, 400);

    // Fecha razonable: ni pasada (con margen de zona horaria) ni a más de 90 días.
    const todayUtc = new Date().toISOString().slice(0, 10);
    const yesterdayUtc = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const maxDate = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
    if (date < yesterdayUtc || date > maxDate) return json({ error: 'Esa fecha no está disponible' }, 400);

    const business = await findBusinessBySlug(admin, slug as string);
    if (!business) return json({ error: 'Este enlace de reservas no está disponible' }, 404);

    const { data: service } = await admin
      .from('services')
      .select('id, name, duration, price')
      .eq('user_id', business.userId)
      .eq('id', serviceId)
      .eq('active', true)
      .maybeSingle();
    if (!service) return json({ error: 'Servicio no disponible' }, 404);

    // --- Revalidar el hueco (misma regla que availability) ---
    const { data: employees } = await admin
      .from('employees')
      .select('id, working_hours')
      .eq('user_id', business.userId)
      .eq('active', true);
    const teamIds = (employees ?? []).map((e: { id: string }) => e.id);
    const employeeHours: Record<string, unknown> = {};
    for (const e of employees ?? []) {
      if ((e as { working_hours?: unknown }).working_hours) {
        employeeHours[(e as { id: string }).id] = (e as { working_hours: unknown }).working_hours;
      }
    }
    let agendaIds: (string | null)[];
    if (typeof employeeId === 'string' && employeeId) {
      if (!teamIds.includes(employeeId)) return json({ error: 'Profesional no disponible' }, 404);
      agendaIds = [employeeId];
    } else {
      agendaIds = teamIds.length > 0 ? teamIds : [null];
    }

    const startMin = timeToMinutes(time);
    const endMin = startMin + service.duration;
    const occupation = (await fetchOccupation(admin, business.userId, [date]))[date];
    const agendas = buildAgendas(business.data, agendaIds, date, employeeHours);
    const chosenAgenda = firstFreeAgenda(occupation, agendas, startMin, endMin);
    if (chosenAgenda === undefined) return json({ error: 'Ese hueco acaba de ocuparse. Elige otro, porfa' }, 409);

    // --- Clienta: casar por teléfono o crear ficha nueva ---
    const { data: clients } = await admin
      .from('clients')
      .select('id, name, phone')
      .eq('user_id', business.userId)
      .not('phone', 'is', null);
    let clientId = (clients ?? []).find((c: { phone: string | null }) => normalizePhone(c.phone ?? '') === phoneDigits)?.id;

    // Anti-abuso: máximo 3 solicitudes online pendientes futuras por clienta.
    if (clientId) {
      const { count } = await admin
        .from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', business.userId)
        .eq('client_id', clientId)
        .eq('status', 'pending')
        .like('notes', 'Reserva online%')
        .gte('date', todayUtc);
      if ((count ?? 0) >= 3) {
        return json({ error: 'Ya tienes varias solicitudes pendientes. El negocio te confirmará pronto 💕' }, 429);
      }
    }

    if (!clientId) {
      clientId = crypto.randomUUID();
      const { error: cliErr } = await admin.from('clients').insert({
        id: clientId,
        user_id: business.userId,
        name,
        phone,
        email: null,
        notes: 'Creada desde tu enlace de reserva online',
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        availability: 'any',
        repeat_interval: null,
        birthday: null,
        tags: [],
        created_at: Date.now(),
      });
      if (cliErr) {
        console.error('[booking-create] error creando clienta:', cliErr.message);
        return json({ error: 'No se pudo crear la reserva' }, 500);
      }
    }

    // Token del enlace de auto-gestión (el cliente podrá cancelar/reagendar).
    const manageToken = crypto.randomUUID();
    const { error: apptErr } = await admin.from('appointments').insert({
      id: crypto.randomUUID(),
      user_id: business.userId,
      client_id: clientId,
      service_id: service.id,
      employee_id: chosenAgenda,
      date,
      time,
      status: 'pending',
      price: service.price,
      duration: service.duration,
      notes: clientNote ? `Reserva online · ${clientNote}` : 'Reserva online',
      tags: [],
      history: [],
      reminder_sent: false,
      manage_token: manageToken,
      created_at: Date.now(),
    });
    if (apptErr) {
      console.error('[booking-create] error creando cita:', apptErr.message);
      return json({ error: 'No se pudo crear la reserva' }, 500);
    }

    return json({ ok: true, businessName: business.data.businessName ?? '', manageToken });
  } catch (e) {
    console.error('[booking-create]', e);
    return json({ error: 'Error inesperado' }, 500);
  }
});
