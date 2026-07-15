import { useConfigStore } from '@/store/useConfigStore';

/** Base pública configurada (sin barra final), o null si no se ha puesto. */
export function publicBase(): string | null {
  const raw = useConfigStore.getState().config.publicBaseUrl?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
}

/**
 * Construye un enlace público (/reserva, /cita…) usando el dominio configurado
 * por la dueña. Si no hay dominio, cae al origin actual: correcto en la web,
 * pero en la app nativa (APK) el origin no es la web pública, por eso conviene
 * configurar `publicBaseUrl` antes de compartir enlaces desde el móvil.
 */
export function buildPublicUrl(path: string): string {
  const base = publicBase() ?? window.location.origin.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
