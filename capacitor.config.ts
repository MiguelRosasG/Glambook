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
    // NUNCA true en un APK distribuido: permitiría inspeccionar el WebView
    // (sesión, datos) desde chrome://inspect con acceso físico al móvil.
    // Para depurar en local: CAP_WEB_DEBUG=true npx cap sync android.
    webContentsDebuggingEnabled: process.env.CAP_WEB_DEBUG === 'true',
  },
};

export default config;
