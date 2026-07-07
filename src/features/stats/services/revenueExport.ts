import type { Appointment, Client, Employee, Service } from '@/types';
import { saveOrShareFile } from '@/utils/fileExport';

/**
 * Export de ingresos por trimestre "para la gestoría": CSV con las citas
 * COMPLETADAS del periodo (fecha, clienta, servicio, importe) y el total.
 * Pensado para la declaración trimestral de una autónoma (modelo 130):
 * se lo manda tal cual a su gestor.
 */

export interface Quarter {
  /** Clave estable, p. ej. "2026-T3". */
  key: string;
  /** Etiqueta para el selector, p. ej. "T3 2026 (jul–sep)". */
  label: string;
  /** Rango [from, to] en YYYY-MM-DD, ambos inclusive. */
  from: string;
  to: string;
}

const QUARTER_MONTHS = ['ene–mar', 'abr–jun', 'jul–sep', 'oct–dic'];

/** Últimos `count` trimestres (el actual primero). */
export function lastQuarters(count = 8, now = new Date()): Quarter[] {
  const out: Quarter[] = [];
  let year = now.getFullYear();
  let q = Math.floor(now.getMonth() / 3); // 0..3
  for (let i = 0; i < count; i++) {
    const startMonth = q * 3;
    const from = `${year}-${String(startMonth + 1).padStart(2, '0')}-01`;
    // Día 0 del mes siguiente al último = último día del trimestre.
    const lastDay = new Date(year, startMonth + 3, 0).getDate();
    const to = `${year}-${String(startMonth + 3).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    out.push({ key: `${year}-T${q + 1}`, label: `T${q + 1} ${year} (${QUARTER_MONTHS[q]})`, from, to });
    q -= 1;
    if (q < 0) { q = 3; year -= 1; }
  }
  return out;
}

/** Importe con coma decimal (formato español, lo que espera Excel-ES). */
function money(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Genera y guarda/comparte el CSV de ingresos del trimestre. Devuelve el número
 * de citas incluidas (0 = trimestre sin ingresos; el caller avisa y no exporta).
 *
 * Separador ';' a propósito: es el que Excel en español abre en columnas
 * directamente (con ',' lo mete todo en una sola columna).
 */
export async function exportQuarterRevenue(opts: {
  quarter: Quarter;
  appointments: Appointment[];
  clients: Client[];
  services: Service[];
  /** Si el negocio tiene equipo, se añade la columna "Profesional" al CSV. */
  employees?: Employee[];
  currency: string;
}): Promise<number> {
  const { quarter, appointments, clients, services, employees = [], currency } = opts;

  const rows = appointments
    .filter((a) => a.status === 'completed' && a.date >= quarter.from && a.date <= quarter.to)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  if (rows.length === 0) return 0;

  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? 'Clienta eliminada';
  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? '—';
  const employeeName = (id: string | null) =>
    id ? employees.find((e) => e.id === id)?.name ?? 'Eliminada' : '';

  // La columna Profesional solo se incluye si el negocio tiene equipo, para no
  // cambiar el formato del archivo a quien trabaja sola.
  const withEmployees = employees.length > 0;

  const header = [
    'Fecha',
    'Hora',
    'Clienta',
    'Servicio',
    ...(withEmployees ? ['Profesional'] : []),
    `Importe (${currency})`,
  ];
  const body = rows.map((a) =>
    [
      a.date,
      a.time,
      clientName(a.clientId),
      serviceName(a.serviceId),
      ...(withEmployees ? [employeeName(a.employeeId)] : []),
      money(a.price),
    ].map(escapeCsv),
  );
  const total = rows.reduce((sum, a) => sum + (a.price || 0), 0);
  const totalRow = ['TOTAL', '', '', `${rows.length} citas`, ...(withEmployees ? [''] : []), money(total)].map(escapeCsv);

  const csv = [header.map(escapeCsv), ...body, totalRow].map((cols) => cols.join(';')).join('\r\n');

  // BOM UTF-8 para que Excel respete los acentos (mismo truco que clientsExport).
  await saveOrShareFile(`ingresos-${quarter.key}.csv`, '﻿' + csv, 'text/csv');
  return rows.length;
}
