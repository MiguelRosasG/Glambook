import { loadLocalDB, saveLocalDB, type LocalDB } from '@/services/localStorageService';

/**
 * Pequeño helper para que cada store de entidad pueda persistir solo su
 * porción de la base de datos local sin tener que conocer el resto.
 * Lee el DB completo actual, fusiona el patch recibido, y guarda de nuevo.
 *
 * Es intencionadamente síncrono y "tonto": la única responsabilidad es
 * mantener localStorage al día. Quien quiera el estado reactivo usa los
 * stores de Zustand (useClientsStore, etc), no este archivo.
 */
export function persistDB(patch: Partial<LocalDB>): void {
  const current = loadLocalDB();
  saveLocalDB({ ...current, ...patch });
}

/** Carga el DB local completo. Útil solo en el arranque de la app (ver App.tsx). */
export function loadInitialDB(): LocalDB {
  return loadLocalDB();
}
