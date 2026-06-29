import type { Client } from '@/types';
import { saveOrShareFile } from '@/utils/fileExport';

const HEADERS = ['Nombre', 'Teléfono', 'Email', 'Cumpleaños', 'Notas', 'Etiquetas'] as const;

/** Escapa un valor para CSV (comillas dobles y separadores seguros). */
function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Genera un CSV con todas las clientas y lo guarda/comparte (descarga en web,
 * menú de compartir en el móvil). Incluye BOM UTF-8 para que Excel respete los
 * acentos.
 */
export async function exportClientsToCsv(clients: Client[]): Promise<void> {
  const rows = clients.map((c) =>
    [c.name, c.phone, c.email, c.birthday ?? '', c.notes, (c.tags ?? []).join(' / ')].map((v) =>
      escapeCsv(String(v ?? '')),
    ),
  );

  const csv = [HEADERS.map(escapeCsv), ...rows].map((cols) => cols.join(',')).join('\r\n');

  await saveOrShareFile(`clientes-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + csv, 'text/csv');
}
