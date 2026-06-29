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
}

/**
 * Lee y valida un archivo de copia. Lanza un Error con mensaje legible si el
 * archivo no es un JSON válido o no tiene la forma de una copia de GlamBook.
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

  const normalized: LocalDB = {
    clients: db.clients,
    services: db.services,
    appointments: db.appointments,
    // Copias antiguas (anteriores a los bloqueos) no traen este campo.
    blocks: db.blocks ?? [],
    config: { ...DEFAULT_CONFIG, ...(db.config ?? {}) },
  };

  return {
    db: normalized,
    counts: {
      clients: normalized.clients.length,
      services: normalized.services.length,
      appointments: normalized.appointments.length,
    },
  };
}
