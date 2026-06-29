import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

/**
 * Guarda/comparte un archivo de texto generado por la app.
 *
 * - En la app del móvil (Capacitor): el truco `<a download>` del navegador NO
 *   funciona dentro del WebView, así que escribimos el fichero con Filesystem y
 *   abrimos el menú de compartir para que la usuaria lo guarde donde quiera
 *   (Drive, Archivos, enviárselo por WhatsApp...).
 * - En web: descarga clásica del navegador.
 *
 * Devuelve true si el archivo se generó (en móvil, false si se cancela el menú).
 */
export async function saveOrShareFile(filename: string, content: string, mimeType: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ title: filename, url: uri, dialogTitle: 'Guardar copia' });
      return true;
    } catch {
      // El usuario cerró el menú de compartir: no es un error.
      return false;
    }
  }

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
