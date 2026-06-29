import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

/**
 * Capa de abstracción sobre los plugins de Capacitor.
 *
 * Ningún componente o servicio debe importar `@capacitor/core` o
 * `@capacitor/preferences` directamente — todo pasa por aquí. Si en el
 * futuro cambiamos de plugin (o de estrategia de almacenamiento nativo),
 * solo se modifica este archivo.
 *
 * Mientras la app corre en navegador (web, antes de generar el APK),
 * `isNativePlatform()` devuelve false y estas funciones funcionan igual
 * gracias a que Capacitor simula Preferences sobre localStorage en web.
 *
 * Ver migracion.md sección 2.A — "Capa de Abstracción de Plugins".
 */

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

export function getPlatform(): string {
  return Capacitor.getPlatform(); // 'web' | 'android' | 'ios'
}

/** Guarda un valor de configuración ligera (no sensible) de forma nativa-friendly. */
export async function setPreference(key: string, value: string): Promise<void> {
  await Preferences.set({ key, value });
}

/** Lee un valor guardado con setPreference. Devuelve null si no existe. */
export async function getPreference(key: string): Promise<string | null> {
  const { value } = await Preferences.get({ key });
  return value;
}

/** Elimina un valor guardado con setPreference. */
export async function removePreference(key: string): Promise<void> {
  await Preferences.remove({ key });
}
