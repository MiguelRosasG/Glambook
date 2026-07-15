// Edge Function PÚBLICA: disponibilidad para la reserva online.
//
// Sin JWT (la llama la página pública /reserva/<slug>, sin login):
//   supabase functions deploy booking-availability --no-verify-jwt
//
// Dos modos:
// - Sin serviceId: ficha pública mínima (nombre del negocio, servicios activos
//   y profesionales activas). NO expone citas, clientas ni datos privados.
// - Con serviceId: huecos libres de los próximos 14 días para ese servicio
//   (y profesional concreta si se pide), calculados con las mismas reglas de
//   agenda de la app.

import { createClient } from 'npm:@supabase/supabase-js';
import { cors, json } from '../_shared/cors.ts';
import { buildAgendas, fetchOccupation, findBusinessBySlug, freeSlotsFor, timeToMinutes } from '../_shared/booking.ts';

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const body = await req.json().catch(() => ({}));
    const { slug, serviceId, employeeId, from, nowTime } = body as Record<string, unknown>;

    const business = await findBusinessBySlug(admin, slug as string);
    if (!business) return json({ error: 'Este enlace de reservas no está disponible' }, 404);

    const [{ data: services }, { data: employees }] = await Promise.all([
      admin
        .from('services')
        .select('id, name, duration, price')
        .eq('user_id', business.userId)
        .eq('active', true)
        .order('name'),
      admin
        .from('employees')
        .select('id, name, working_hours')
        .eq('user_id', business.userId)
        .eq('active', true)
        .order('name'),
    ]);

    // Mapa id -> horario propio de la profesional (para el cruce de disponibilidad).
    const employeeHours: Record<string, unknown> = {};
    for (const e of employees ?? []) {
      if ((e as { working_hours?: unknown }).working_hours) {
        employeeHours[(e as { id: string }).id] = (e as { working_hours: unknown }).working_hours;
      }
    }

    if (!serviceId) {
      return json({
        businessName: business.data.businessName ?? '',
        currency: business.data.currency ?? '€',
        services: services ?? [],
        employees: (employees ?? []).map((e: { id: string; name: string }) => ({ id: e.id, name: e.name })),
        showNotes: business.data.bookingShowNotes === true,
      });
    }

    const service = (services ?? []).find((s: { id: string }) => s.id === serviceId);
    if (!service) return json({ error: 'Servicio no disponible' }, 404);

    // Agendas candidatas: una profesional concreta, o cualquiera del equipo,
    // o la agenda única del negocio ([null]) si no hay equipo.
    const teamIds = (employees ?? []).map((e: { id: string }) => e.id);
    let agendaIds: (string | null)[];
    if (typeof employeeId === 'string' && employeeId) {
      if (!teamIds.includes(employeeId)) return json({ error: 'Profesional no disponible' }, 404);
      agendaIds = [employeeId];
    } else {
      agendaIds = teamIds.length > 0 ? teamIds : [null];
    }

    // Reglas de reserva (config del negocio, con topes de seguridad).
    const daysAhead = clampInt(business.data?.bookingMaxDaysAhead, 1, MAX_DAYS_AHEAD, DEFAULT_DAYS_AHEAD);
    const minNoticeMin = clampInt(business.data?.bookingMinNoticeHours, 0, 24 * 90, 0) * 60;
    const slotStep = clampInt(business.data?.bookingSlotStep, 0, 240, 15);

    // Ventana de días: arranca en la fecha local de la clienta (la manda su
    // navegador); si no llega, hoy en UTC. Solo afecta a qué días se enseñan.
    const fromStr =
      typeof from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : new Date().toISOString().slice(0, 10);
    const dates = Array.from({ length: daysAhead }, (_, i) => addDaysStr(fromStr, i));
    const occupation = await fetchOccupation(admin, business.userId, dates);

    // Momento más temprano permitido = hora actual de la clienta + antelación
    // mínima, medido en minutos desde la medianoche del día 0. Para el día i, el
    // hueco a la hora t está a i*1440 + t minutos de esa medianoche.
    const nowMin = typeof nowTime === 'string' && /^\d{2}:\d{2}$/.test(nowTime) ? timeToMinutes(nowTime) : 0;
    const earliestAbs = nowMin + minNoticeMin;

    const days = dates.map((date, i) => ({
      date,
      slots: freeSlotsFor(
        occupation[date],
        service.duration,
        buildAgendas(business.data, agendaIds, date, employeeHours),
        Math.max(0, earliestAbs - i * 1440),
        slotStep,
      ),
    }));

    return json({ days });
  } catch (e) {
    console.error('[booking-availability]', e);
    return json({ error: 'Error inesperado' }, 500);
  }
});
