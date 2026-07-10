/**
 * Claves de localStorage centralizadas. Si cambia el nombre de la app
 * o se necesita versionar el esquema de datos local, solo se toca aquí.
 *
 * Las claves de DATOS se componen en dos niveles:
 *   1. ENTORNO (prod/int): para que la BBDD de pruebas no comparta "caja" con la
 *      real en el mismo navegador. Producción mantiene la clave SIN sufijo a
 *      propósito, para no afectar a las instalaciones ya existentes en el móvil.
 *   2. USUARIO (multi-negocio): cuando hay sesión, se añade el id del usuario,
 *      para que dos cuentas en el mismo dispositivo no mezclen sus datos.
 *
 * Por eso las claves de DATOS son FUNCIONES (dataKeys): el usuario solo se conoce
 * tras el login, así que la clave se calcula en cada acceso. Sin usuario activo
 * (modo mono-negocio o sesión cerrada) quedan exactamente igual que antes: solo
 * con el sufijo de entorno.
 */
const APP_ENV = (import.meta.env.VITE_APP_ENV as string | undefined) ?? 'dev';
const ENV_SUFFIX = APP_ENV === 'prod' ? '' : `_${APP_ENV}`;

/**
 * Usuario activo para el namespacing de las claves de datos. null = sin sesión
 * (las claves quedan solo con el sufijo de entorno). Lo fija useAuthStore al
 * cambiar la sesión; ningún otro módulo debería escribirlo.
 */
let activeUserScope: string | null = null;

/** Fija (o limpia con null) el usuario activo para las claves de datos. */
export function setUserScope(userId: string | null): void {
  activeUserScope = userId;
}

/** Sufijo de usuario que se compone sobre el de entorno. Vacío si no hay sesión. */
function userSuffix(): string {
  return activeUserScope ? `_u_${activeUserScope}` : '';
}

/**
 * Claves de DATOS (dependen del entorno y del usuario activo). Son funciones a
 * propósito: ver la cabecera del archivo.
 */
export const dataKeys = {
  db: () => `natalianails_v1${ENV_SUFFIX}${userSuffix()}`,
  /** Copia "último estado bueno" de la BBDD local, para recuperarse si db se corrompe. */
  dbBackup: () => `natalianails_v1_backup${ENV_SUFFIX}${userSuffix()}`,
  syncQueue: () => `natalianails_sync_queue${ENV_SUFFIX}${userSuffix()}`,
  /** Marca de que el usuario ya vio el modal de bienvenida del trial (una vez). */
  welcomeSeen: () => `nn_welcome_seen${ENV_SUFFIX}${userSuffix()}`,
  /** Marca de que el usuario ya completó (o saltó) el onboarding inicial. */
  onboardingDone: () => `nn_onboarding_done${ENV_SUFFIX}${userSuffix()}`,
} as const;

export const STORAGE_KEYS = {
  // Preferencias no-datos: se comparten entre entornos y usuarios a propósito (cosméticas).
  THEME: 'nn_theme',
  /** Paleta de acento elegida (terracota/rosa/ambar/salvia). Ver useUIStore. */
  ACCENT: 'nn_accent',
  /** Marca de tiempo (epoch ms) de la última copia de seguridad descargada. */
  LAST_BACKUP_AT: 'nn_last_backup_at',
} as const;
