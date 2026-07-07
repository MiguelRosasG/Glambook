import { loadLocalDB, type LocalDB } from '@/services/localStorageService';
import { STORAGE_KEYS } from '@/config/storageKeys';
import { saveOrShareFile } from '@/utils/fileExport';
import { DEFAULT_CONFIG } from '@/types';

/** Versión del formato de copia, por si el esquema cambia en el futuro. */
const BACKUP_VERSION = 1;

/** Marca de tiempo (epoch ms) de la última copia descargada, o null si nunca. */
export function getLastBackupAt(): number | null {
  const raw = localStorage.getItem(STORAGE_KEYS.LAST_BACKUP_AT);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : null;
}

interface BackupFile {
  app: 'glambook';
  version: number;
  exportedAt: string;
  db: LocalDB;
}

/**
 * Genera un JSON con TODA la base de datos local y lo guarda/comparte.
 * Devuelve true si se generó (false si se cancela el menú en el móvil), para
 * que el llamante solo registre la fecha cuando de verdad se hizo la copia.
 */
export async function exportBackup(): Promise<boolean> {
  const payload: BackupFile = {
    app: 'glambook',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    db: loadLocalDB(),
  };

  const filename = `glambook-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const saved = await saveOrShareFile(filename, JSON.stringify(payload, null, 2), 'application/json');
  if (saved) localStorage.setItem(STORAGE_KEYS.LAST_BACKUP_AT, String(Date.now()));
  return saved;
}

export interface ParsedBackup {
  db: LocalDB;
  counts: { clients: number; services: number; appointments: number };
  /** Registros descartados por estar malformados (0 en una copia sana). */
  discarded: number;
}

// ---------------------------------------------------------------------------
// Validación por registro. Una copia editada a mano o corrupta no debe poder
// envenenar el localStorage (y de ahí la nube vía sync). Se valida la forma
// mínima de cada registro y se DESCARTAN los malformados en vez de rechazar
// la copia entera: restaurar 99 clientas buenas vale más que perderlas todas
// por 1 rota. `discarded` permite avisar al usuario de cuántos se saltaron.
// ---------------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidClient(v: unknown): boolean {
  return isRecord(v) && isStr(v.id) && v.id.length > 0 && isStr(v.name) && v.name.trim().length > 0;
}

function isValidService(v: unknown): boolean {
  return isRecord(v) && isStr(v.id) && v.id.length > 0 && isStr(v.name) && isNum(v.duration) && v.duration > 0;
}

function isValidEmployee(v: unknown): boolean {
  return isRecord(v) && isStr(v.id) && v.id.length > 0 && isStr(v.name) && v.name.trim().length > 0;
}

function isValidAppointment(v: unknown): boolean {
  return (
    isRecord(v) &&
    isStr(v.id) && v.id.length > 0 &&
    isStr(v.clientId) && v.clientId.length > 0 &&
    isStr(v.date) && DATE_RE.test(v.date) &&
    isStr(v.time) && TIME_RE.test(v.time)
  );
}

function isValidBlock(v: unknown): boolean {
  return (
    isRecord(v) &&
    isStr(v.id) && v.id.length > 0 &&
    isStr(v.date) && DATE_RE.test(v.date) &&
    isStr(v.start) && TIME_RE.test(v.start) &&
    isStr(v.end) && TIME_RE.test(v.end)
  );
}

function filterValid<T>(items: unknown[], isValid: (v: unknown) => boolean): { kept: T[]; dropped: number } {
  const kept = items.filter(isValid) as T[];
  return { kept, dropped: items.length - kept.length };
}

/**
 * Lee y valida un archivo de copia. Lanza un Error con mensaje legible si el
 * archivo no es un JSON válido o no tiene la forma de una copia de GlamBook.
 * Los registros individuales malformados se descartan (ver `discarded`).
 */
export async function readBackupFile(file: File): Promise<ParsedBackup> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('El archivo no es un JSON válido');
  }

  const db = (parsed as { db?: Partial<LocalDB> })?.db;
  if (
    !db ||
    typeof db !== 'object' ||
    !Array.isArray(db.clients) ||
    !Array.isArray(db.services) ||
    !Array.isArray(db.appointments)
  ) {
    throw new Error('El archivo no es una copia de GlamBook válida');
  }

  const clients = filterValid<LocalDB['clients'][number]>(db.clients, isValidClient);
  const services = filterValid<LocalDB['services'][number]>(db.services, isValidService);
  const appointments = filterValid<LocalDB['appointments'][number]>(db.appointments, isValidAppointment);
  // Copias antiguas (anteriores a los bloqueos / al equipo) no traen estos campos.
  const blocks = filterValid<LocalDB['blocks'][number]>(db.blocks ?? [], isValidBlock);
  const employees = filterValid<LocalDB['employees'][number]>(db.employees ?? [], isValidEmployee);

  // Las citas de clientas descartadas quedarían huérfanas (romperían la FK al
  // sincronizar): se descartan también.
  const clientIds = new Set(clients.kept.map((c) => c.id));
  const orphaned = appointments.kept.filter((a) => !clientIds.has(a.clientId)).length;
  const usableAppointments = appointments.kept.filter((a) => clientIds.has(a.clientId));

  const normalized: LocalDB = {
    clients: clients.kept,
    services: services.kept,
    employees: employees.kept,
    appointments: usableAppointments,
    blocks: blocks.kept,
    config: { ...DEFAULT_CONFIG, ...(isRecord(db.config) ? db.config : {}) },
  };

  return {
    db: normalized,
    counts: {
      clients: normalized.clients.length,
      services: normalized.services.length,
      appointments: normalized.appointments.length,
    },
    discarded:
      clients.dropped + services.dropped + employees.dropped + appointments.dropped + blocks.dropped + orphaned,
  };
}
