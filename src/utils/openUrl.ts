import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

/**
 * Abre una URL externa sin sacar al usuario de la app: en móvil (Capacitor) usa
 * el navegador del sistema en una capa encima; en web abre una pestaña nueva.
 * Se usa para enlaces informativos (legales, ayuda...). Ignora URLs vacías.
 */
export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
