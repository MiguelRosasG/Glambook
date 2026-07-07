import { dataKeys } from '@/config/storageKeys';
import type { Client, Service, Employee, Appointment, TimeBlock, BusinessConfig } from '@/types';
import { DEFAULT_CONFIG } from '@/types';

/**
 * Forma completa de la base de datos local. Este es el "origen de verdad"
 * mientras la app está en uso: todo se lee y escribe aquí primero, y
 * Supabase se sincroniza en segundo plano (ver syncService.ts).
 *
 * Nota: `blocks` (bloqueos de tiempo) vive SOLO aquí en local; no tiene tabla
 * en Supabase, así que el sync nunca lo sobrescribe.
 */
export interface LocalDB {
  clients: Client[];
  services: Service[];
  employees: Employee[];
  appointments: Appointment[];
  blocks: TimeBlock[];
  config: BusinessConfig;
}

function emptyDB(): LocalDB {
  return { clients: [], services: [], employees: [], appointments: [], blocks: [], config: DEFAULT_CONFIG };
}

/**
 * Una cita es utilizable si conserva sus campos mínimos. Descarta registros
 * corruptos (p.ej. con date/time perdidos por un bug previo) antes de que
 * lleguen a los stores y rompan el render. La copia buena sigue en Supabase
 * y vuelve en el siguiente sync completo.
 */
function isUsableAppointment(a: Appointment): boolean {
  return Boolean(a && a.id && a.clientId && a.date && a.time);
}

function normalizeDB(parsed: Partial<LocalDB>): LocalDB {
  return {
    clients: parsed.clients ?? [],
    services: parsed.services ?? [],
    employees: parsed.employees ?? [],
    appointments: (parsed.appointments ?? []).filter(isUsableAppointment),
    blocks: parsed.blocks ?? [],
    config: { ...DEFAULT_CONFIG, ...parsed.config },
  };
}

/** True si la DB tiene algún dato de negocio (no solo la config por defecto). */
function hasData(db: LocalDB): boolean {
  return (
    db.clients.length > 0 ||
    db.services.length > 0 ||
    db.employees.length > 0 ||
    db.appointments.length > 0 ||
    db.blocks.length > 0
  );
}

/**
 * Carga la BBDD local. Red de seguridad: si la clave principal falta o está
 * corrupta, intenta recuperarse de la copia "último estado bueno" (DB_BACKUP)
 * y, si la encuentra, la restaura en la clave principal. Solo si ambas fallan
 * devuelve una vacía.
 */
export function loadLocalDB(): LocalDB {
  try {
    const raw = localStorage.getItem(dataKeys.db());
    if (raw) return normalizeDB(JSON.parse(raw) as Partial<LocalDB>);
  } catch (e) {
    console.warn('[localStorageService] DB principal corrupta, intentando recuperar de la copia:', e);
  }

  // Recuperación desde la copia de seguridad local.
  try {
    const backupRaw = localStorage.getItem(dataKeys.dbBackup());
    if (backupRaw) {
      const recovered = normalizeDB(JSON.parse(backupRaw) as Partial<LocalDB>);
      if (hasData(recovered)) {
        console.warn('[localStorageService] Recuperados los datos desde la copia de seguridad local.');
        saveLocalDB(recovered); // restaurar la clave principal
        return recovered;
      }
    }
  } catch (e) {
    console.warn('[localStorageService] La copia de seguridad local también falló:', e);
  }

  return emptyDB();
}

/** Guarda la base de datos completa en localStorage. */
export function saveLocalDB(db: LocalDB): void {
  try {
    localStorage.setItem(dataKeys.db(), JSON.stringify(db));
  } catch (e) {
    console.warn('[localStorageService] Error guardando DB local:', e);
  }
}

/**
 * Guarda una copia "último estado bueno" aparte de la clave principal, para
 * poder recuperarse si esta se corrompe. Solo copia si hay datos reales, para
 * no pisar una copia buena con una BBDD vacía (p. ej. recién instalada).
 */
export function snapshotLocalDB(): void {
  try {
    const db = loadLocalDB();
    if (!hasData(db)) return;
    localStorage.setItem(dataKeys.dbBackup(), JSON.stringify(db));
  } catch (e) {
    console.warn('[localStorageService] Error creando copia de seguridad local:', e);
  }
}
