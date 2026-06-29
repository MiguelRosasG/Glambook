import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuración de Capacitor. webDir debe coincidir con build.outDir de
 * Vite (por defecto 'dist'). appId sigue el formato de paquete inverso
 * (com.empresa.app) requerido por Google Play / App Store — cámbialo
 * antes de publicar si vas a usar tu propia cuenta de desarrollador.
 */
const config: CapacitorConfig = {
  appId: 'com.glambook.app',
  appName: 'GlamBook',
  webDir: 'dist',
  server: {
    // androidScheme 'https' evita problemas de contenido mixto con Supabase
    // (que sirve todo por https) dentro del WebView de Android.
    androidScheme: 'https',
  },
  android: {
    // Permite trazas más detalladas en `adb logcat` durante desarrollo.
    webContentsDebuggingEnabled: true,
  },
};

export default config;
