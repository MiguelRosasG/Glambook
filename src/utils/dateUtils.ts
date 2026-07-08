/**
 * Utilidades de fecha. Todas las fechas de la app se manejan como strings
 * 'YYYY-MM-DD' (nunca como objetos Date serializados) para evitar problemas
 * de timezone al guardar en Supabase o localStorage.
 */

const DAY_LETTERS_ES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const WEEKDAY_NAMES_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTH_NAMES_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Devuelve la fecha de hoy en formato YYYY-MM-DD (zona horaria local). */
export function todayStr(): string {
  return dateToStr(new Date());
}

/** Convierte un objeto Date a string YYYY-MM-DD usando la zona horaria local. */
export function dateToStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parsea un string YYYY-MM-DD a un objeto Date a mediodía local (evita saltos de día por DST). */
export function parseDate(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00`);
}

/** Devuelve la fecha (YYYY-MM-DD) que resulta de sumar N días a hoy. Acepta negativos. */
export function daysFromNow(offset: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
}

/** Días enteros transcurridos entre dos fechas YYYY-MM-DD (toStr - fromStr, puede ser negativo). */
export function daysBetween(fromStr: string, toStr: string): number {
  const from = parseDate(fromStr).getTime();
  const to = parseDate(toStr).getTime();
  return Math.round((to - from) / 86_400_000);
}

/** Suma N días a una fecha dada (string YYYY-MM-DD) y devuelve el nuevo string. */
export function addDays(dateStr: string, days: number): string {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + days);
  return dateToStr(d);
}

/** Lunes de la semana a la que pertenece la fecha (string YYYY-MM-DD). */
export function startOfWeek(dateStr: string): string {
  const d = parseDate(dateStr);
  const sinceMonday = (d.getDay() + 6) % 7; // getDay: 0=domingo
  d.setDate(d.getDate() - sinceMonday);
  return dateToStr(d);
}

/** Suma N semanas a una fecha dada (string YYYY-MM-DD) y devuelve el nuevo string. */
export function addWeeks(dateStr: string, weeks: number): string {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + weeks * 7);
  return dateToStr(d);
}

/** Letra del día de la semana en español (D, L, M, X, J, V, S) para un string YYYY-MM-DD. */
export function dayLetter(dateStr: string): string {
  return DAY_LETTERS_ES[parseDate(dateStr).getDay()];
}

/** Número de día del mes (1-31) para un string YYYY-MM-DD. */
export function dayNum(dateStr: string): number {
  return parseDate(dateStr).getDate();
}

/** Nombre completo del día de la semana en español, para un string YYYY-MM-DD. */
export function weekdayName(dateStr: string): string {
  return WEEKDAY_NAMES_ES[parseDate(dateStr).getDay()];
}

/** true si dateStr corresponde al día 1 de su mes. */
export function isFirstOfMonth(dateStr: string): boolean {
  return parseDate(dateStr).getDate() === 1;
}

/** Etiqueta "Mes Año" en español para el separador del strip de agenda. */
export function monthYearLabel(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${MONTH_NAMES_ES[d.getMonth()]} ${d.getFullYear()}`;
}

/** Formatea una fecha YYYY-MM-DD a algo legible como "Lun, 16 jun". */
export function fmtDate(dateStr: string): string {
  const d = parseDate(dateStr);
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return `${dayNames[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES_ES[d.getMonth()].toLowerCase()}`;
}

/** Versión corta de fmtDate sin el día de la semana, para listas compactas: "16 jun". */
export function fmtTimeLabel(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${d.getDate()} ${MONTH_NAMES_ES[d.getMonth()].toLowerCase()}`;
}

/** Etiqueta amigable para el título de la agenda: "Hoy", "Mañana" o fecha formateada. */
export function dateLabel(dateStr: string): string {
  const today = todayStr();
  const tomorrow = dateToStr(daysFromNow(1));
  if (dateStr === today) return 'Hoy';
  if (dateStr === tomorrow) return 'Mañana';
  return fmtDate(dateStr);
}

/** Convierte 'HH:MM' a minutos totales desde medianoche. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Convierte minutos totales desde medianoche a 'HH:MM'. */
export function minutesToTime(totalMinutes: number): string {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Formatea minutos de duración como "1h 30min", "45min", etc. */
export function minutesToHM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/** Devuelve los próximos N días (incluyendo hoy si offset incluye 0) como array de strings YYYY-MM-DD. */
export function buildDateRange(startOffset: number, count: number): string[] {
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    days.push(dateToStr(daysFromNow(startOffset + i)));
  }
  return days;
}

/**
 * Comprueba si una fecha de cumpleaños (YYYY-MM-DD, el año es irrelevante)
 * cae dentro de los próximos `withinDays` días (incluyendo hoy).
 * Devuelve una etiqueta legible ('hoy', 'mañana', 'el jueves') o null si no aplica.
 */
export function birthdayLabelWithinDays(birthday: string | null, withinDays = 7): string | null {
  if (!birthday) return null;
  const bdayMonth = parseInt(birthday.slice(5, 7), 10);
  const bdayDay = parseInt(birthday.slice(8, 10), 10);
  const today = new Date();

  for (let i = 0; i < withinDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    if (d.getMonth() + 1 === bdayMonth && d.getDate() === bdayDay) {
      if (i === 0) return 'hoy';
      if (i === 1) return 'mañana';
      return `el ${WEEKDAY_NAMES_ES[d.getDay()]}`;
    }
  }
  return null;
}
