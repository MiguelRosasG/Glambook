// Lógica compartida de la RESERVA ONLINE (booking-availability y booking-create).
//
// Duplica a propósito, y en versión mínima, tres reglas de la app (Deno no
// puede importar src/): occupiesSameAgenda, la expansión de bloqueos
// recurrentes y el solape por duración. Si alguna cambia en la app, cambiarla
// también aquí (están señalizadas en src/utils con el mismo nombre).

// deno-lint-ignore-file no-explicit-any

/** null/undefined = sin asignar = ocupa a TODO el negocio (regla central de agendas). */
export function occupiesSameAgenda(a: string | null | undefined, b: string | null | undefined): boolean {
  return !a || !b || a === b;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** ¿Un bloqueo (puntual o recurrente) aplica en la fecha dada? (= utils/blocks). */
export function blockAppliesOn(block: { date: string; recurrence: number[] | null }, dateStr: string): boolean {
  const rec = block.recurrence;
  if (!rec || rec.length === 0) return block.date === dateStr;
  if (dateStr < block.date) return false;
  const weekday = new Date(`${dateStr}T00:00:00`).getDay();
  return rec.includes(weekday);
}

const JS_DAY_TO_KEY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Rango laboral (minutos) de un objeto workingHours para una fecha, o null si cierra. */
export function workingRangeFromHours(hours: any, dateStr: string): { start: number; end: number } | null {
  const key = JS_DAY_TO_KEY[new Date(`${dateStr}T00:00:00`).getDay()];
  const day = hours?.[key];
  if (!day?.open) return null;
  return { start: timeToMinutes(day.start), end: timeToMinutes(day.end) };
}

/** Horario laboral del día (minutos) según la config del negocio, o null si cierra. */
export function workingRangeFor(configData: any, dateStr: string): { start: number; end: number } | null {
  return workingRangeFromHours(configData?.workingHours, dateStr);
}

/** La reserva está activa tanto si se guardó como booleano true como si por
 * alguna vía quedó el texto "true" (tolerante a datos heredados). */
function bookingIsEnabled(v: unknown): boolean {
  return v === true || v === 'true';
}

/** Negocio con la reserva online activa, localizado por su slug público.
 *
 * NO usa maybeSingle (revienta con varias filas) NI se fía solo del filtro de
 * la BBDD: trae los negocios con la reserva activada y confirma el slug en JS,
 * insensible a mayúsculas y espacios. Así es correcto aunque haya muchos
 * negocios y tolerante a cómo se haya guardado el dato. */
export async function findBusinessBySlug(
  admin: any,
  slug: string,
): Promise<{ userId: string; data: any } | null> {
  if (typeof slug !== 'string') return null;
  const wanted = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(wanted)) return null;

  const { data, error } = await admin.from('config').select('user_id, data').not('data->>bookingSlug', 'is', null);
  if (error || !Array.isArray(data)) return null;
  const row = data.find(
    (r: any) =>
      bookingIsEnabled(r?.data?.bookingEnabled) &&
      typeof r?.data?.bookingSlug === 'string' &&
      r.data.bookingSlug.trim().toLowerCase() === wanted,
  );
  return row ? { userId: row.user_id, data: row.data } : null;
}

export interface Occupation {
  start: number;
  end: number;
  employeeId: string | null;
}

/** Ocupaciones (citas activas + bloqueos) del negocio para un conjunto de fechas. */
export async function fetchOccupation(
  admin: any,
  userId: string,
  dates: string[],
): Promise<Record<string, Occupation[]>> {
  const [{ data: appts }, { data: blocks }] = await Promise.all([
    admin
      .from('appointments')
      .select('date, time, duration, employee_id, status')
      .eq('user_id', userId)
      .in('date', dates)
      .not('status', 'in', '(cancelled,noshow)'),
    // Los bloqueos recurrentes aplican a cualquier fecha futura: se traen todos
    // los del negocio (tabla pequeña) y se expanden por fecha.
    admin.from('blocks').select('date, start_time, end_time, recurrence, employee_id').eq('user_id', userId),
  ]);

  const byDate: Record<string, Occupation[]> = {};
  for (const date of dates) {
    byDate[date] = [
      ...(appts ?? [])
        .filter((a: any) => a.date === date)
        .map((a: any) => ({
          start: timeToMinutes(a.time),
          end: timeToMinutes(a.time) + (a.duration || 60),
          employeeId: a.employee_id ?? null,
        })),
      ...(blocks ?? [])
        .filter((b: any) => blockAppliesOn({ date: b.date, recurrence: b.recurrence }, date))
        .map((b: any) => ({
          start: timeToMinutes(b.start_time),
          end: timeToMinutes(b.end_time),
          employeeId: b.employee_id ?? null,
        })),
    ];
  }
  return byDate;
}

/** Una agenda candidata para una fecha: su id (o null = negocio sin equipo) y
 * su rango laboral de ese día (null si esa persona no trabaja ese día). */
export interface AgendaSlot {
  id: string | null;
  range: { start: number; end: number } | null;
}

/**
 * ¿Alguna agenda candidata está libre para [startMin, endMin) Y dentro de su
 * propio horario? Devuelve el id de la primera agenda válida (o null = sin
 * equipo), o undefined si ninguna. Respeta el horario propio de cada profesional.
 */
export function firstFreeAgenda(
  occupation: Occupation[],
  agendas: AgendaSlot[],
  startMin: number,
  endMin: number,
): string | null | undefined {
  const found = agendas.find(
    (ag) =>
      ag.range &&
      startMin >= ag.range.start &&
      endMin <= ag.range.end &&
      !occupation.some((occ) => occupiesSameAgenda(occ.employeeId, ag.id) && startMin < occ.end && endMin > occ.start),
  );
  return found ? found.id : undefined;
}

/** Huecos libres (HH:MM) de un día para una duración y agendas dadas.
 * Cada agenda lleva su propio rango (horario del negocio o de la profesional).
 * `stepMin`: paso entre huecos (0 = usar la propia duración, huecos consecutivos). */
export function freeSlotsFor(
  occupation: Occupation[],
  durationMin: number,
  agendas: AgendaSlot[],
  notBeforeMin = 0,
  stepMin = 15,
): string[] {
  const ranges = agendas.map((a) => a.range).filter((r): r is { start: number; end: number } => r !== null);
  if (ranges.length === 0) return [];
  const scanStart = Math.min(...ranges.map((r) => r.start));
  const scanEnd = Math.max(...ranges.map((r) => r.end));
  const step = stepMin > 0 ? stepMin : durationMin;
  const slots: string[] = [];
  for (let t = scanStart; t + durationMin <= scanEnd; t += step) {
    if (t < notBeforeMin) continue;
    if (firstFreeAgenda(occupation, agendas, t, t + durationMin) !== undefined) {
      slots.push(minutesToTime(t));
    }
  }
  return slots;
}

/** Construye las agendas candidatas con su rango laboral para una fecha.
 * `employeeHours`: mapa id -> workingHours propio (o ausente = hereda el negocio). */
export function buildAgendas(
  configData: any,
  agendaIds: (string | null)[],
  dateStr: string,
  employeeHours: Record<string, any>,
): AgendaSlot[] {
  return agendaIds.map((id) => {
    const own = id && employeeHours[id] ? employeeHours[id] : null;
    const range = own ? workingRangeFromHours(own, dateStr) : workingRangeFor(configData, dateStr);
    return { id, range };
  });
}
