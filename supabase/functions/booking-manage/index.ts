// Edge Function PÚBLICA: auto-gestión de una cita por el cliente.
//
// Sin JWT (la llama la página pública /cita/<token>, sin login):
//   supabase functions deploy booking-manage --no-verify-jwt
//
// Localiza la cita por su `manage_token` (secreto, único) y, según lo que
// permita el negocio en sus reglas, deja al cliente:
//   - action 'get':        ver el estado de su cita y qué puede hacer.
//   - action 'cancel':     cancelarla.
//   - action 'slots':      ver huecos libres para cambiarla.
//   - action 'reschedule': moverla a un hueco nuevo (revalida que sigue libre).
//
// Respeta las mismas reglas que la reserva (horario del negocio y de la
// profesional, antelación, días vista, granularidad) y el límite de horas antes
// de la cita configurado por el negocio.

import { createClient } from 'npm:@supabase/supabase-js';
import { cors, json } from '../_shared/cors.ts';
import { buildAgendas, fetchOccupation, firstFreeAgenda, freeSlotsFor, timeToMinutes } from '../_shared/booking.ts';

const DEFAULT_DAYS_AHEAD = 30;
const MAX_DAYS_AHEAD = 90;

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function addDaysStr(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// deno-lint-ignore no-explicit-any
async function employeeHoursMap(admin: any, userId: string): Promise<{ ids: string[]; hours: Record<string, unknown> }> {
  const { data: emps } = await admin.from('employees').select('id, working_hours').eq('user_id', userId).eq('active', true);
  const hours: Record<string, unknown> = {};
  const ids: string[] = [];
  for (const e of emps ?? []) {
    ids.push(e.id);
    if (e.working_hours) hours[e.id] = e.working_hours;
  }
  return { ids, hours };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const body = await req.json().catch(() => ({}));
    const { token, action, date, time, from, nowTime } = body as Record<string, unknown>;

    if (typeof token !== 'string' || !/^[a-f0-9-]{16,64}$/i.test(token)) {
      return json({ error: 'Este enlace no es válido' }, 400);
    }

    const { data: appt } = await admin
      .from('appointments')
      .select('id, user_id, service_id, employee_id, date, time, duration, status')
      .eq('manage_token', token)
      .maybeSingle();
    if (!appt) return json({ error: 'No encontramos esta cita' }, 404);

    const [{ data: configRow }, { data: service }] = await Promise.all([
      admin.from('config').select('data').eq('user_id', appt.user_id).maybeSingle(),
      admin.from('services').select('id, name, duration').eq('user_id', appt.user_id).eq('id', appt.service_id).maybeSingle(),
    ]);
    const cfg = configRow?.data ?? {};
    const businessName = cfg.businessName ?? '';
    const serviceName = service?.name ?? 'tu cita';
    const duration = appt.duration || service?.duration || 60;

    const allowCancel = cfg.bookingAllowCancel !== false;
    const allowReschedule = cfg.bookingAllowReschedule !== false;
    const limitHours = clampInt(cfg.bookingCancelLimitHours, 0, 24 * 90, 0);

    const isActive = appt.status === 'pending' || appt.status === 'confirmed';
    // ¿Queda tiempo suficiente antes de la cita? (aprox., hora del negocio).
    const apptMs = new Date(`${appt.date}T${appt.time}:00`).getTime();
    const withinLimit = limitHours === 0 ? true : apptMs - Date.now() >= limitHours * 3_600_000;
    const canCancel = isActive && allowCancel && withinLimit;
    const canReschedule = isActive && allowReschedule && withinLimit;

    if (!action || action === 'get') {
      return json({
        status: appt.status,
        serviceName,
        date: appt.date,
        time: appt.time,
        businessName,
        canCancel,
        canReschedule,
        limitHours,
      });
    }

    if (action === 'cancel') {
      if (!canCancel) return json({ error: 'Esta cita ya no se puede cancelar' }, 409);
      const { error } = await admin.from('appointments').update({ status: 'cancelled' }).eq('id', appt.id).eq('manage_token', token);
      if (error) return json({ error: 'No se pudo cancelar. Inténtalo de nuevo.' }, 500);
      return json({ ok: true });
    }

    // Agenda(s) sobre las que se mueve la cita: se mantiene la profesional que
    // tenía (o la agenda única del negocio si no había).
    const agendaIds: (string | null)[] = [appt.employee_id ?? null];

    if (action === 'slots') {
      if (!canReschedule) return json({ error: 'Esta cita no se puede cambiar' }, 409);
      const daysAhead = clampInt(cfg.bookingMaxDaysAhead, 1, MAX_DAYS_AHEAD, DEFAULT_DAYS_AHEAD);
      const minNoticeMin = clampInt(cfg.bookingMinNoticeHours, 0, 24 * 90, 0) * 60;
      const slotStep = clampInt(cfg.bookingSlotStep, 0, 240, 15);
      const fromStr =
        typeof from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : new Date().toISOString().slice(0, 10);
      const dates = Array.from({ length: daysAhead }, (_, i) => addDaysStr(fromStr, i));
      const occupation = await fetchOccupation(admin, appt.user_id, dates);
      const { hours } = await employeeHoursMap(admin, appt.user_id);
      const nowMin = typeof nowTime === 'string' && /^\d{2}:\d{2}$/.test(nowTime) ? timeToMinutes(nowTime) : 0;
      const earliestAbs = nowMin + minNoticeMin;
      const days = dates.map((d, i) => ({
        date: d,
        slots: freeSlotsFor(
          occupation[d],
          duration,
          buildAgendas(cfg, agendaIds, d, hours),
          Math.max(0, earliestAbs - i * 1440),
          slotStep,
        ),
      }));
      return json({ days });
    }

    if (action === 'reschedule') {
      if (!canReschedule) return json({ error: 'Esta cita no se puede cambiar' }, 409);
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'Fecha no válida' }, 400);
      if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return json({ error: 'Hora no válida' }, 400);

      const startMin = timeToMinutes(time);
      const endMin = startMin + duration;
      const occupation = (await fetchOccupation(admin, appt.user_id, [date]))[date];
      const { hours } = await employeeHoursMap(admin, appt.user_id);
      const agendas = buildAgendas(cfg, agendaIds, date, hours);
      const chosen = firstFreeAgenda(occupation, agendas, startMin, endMin);
      if (chosen === undefined) return json({ error: 'Ese hueco acaba de ocuparse. Elige otro.' }, 409);

      const { error } = await admin
        .from('appointments')
        .update({ date, time, employee_id: chosen })
        .eq('id', appt.id)
        .eq('manage_token', token);
      if (error) return json({ error: 'No se pudo cambiar. Inténtalo de nuevo.' }, 500);
      return json({ ok: true });
    }

    return json({ error: 'Acción no válida' }, 400);
  } catch (e) {
    console.error('[booking-manage]', e);
    return json({ error: 'Error inesperado' }, 500);
  }
});
