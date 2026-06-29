/**
 * Utilidades de formateo: teléfonos, moneda, iniciales, colores de avatar.
 */

/** Formatea un teléfono español tipo "612345678" a "612 345 678". Si no tiene 9 dígitos, lo devuelve tal cual. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 9) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)}`;
  }
  return phone;
}

/** Formatea un número como moneda usando el símbolo dado (por defecto €). */
export function formatCurrency(amount: number, currencySymbol = '€'): string {
  return `${amount.toFixed(amount % 1 === 0 ? 0 : 2)}${currencySymbol}`;
}

/** Extrae las iniciales (máx 2 letras) del nombre completo de una persona. */
export function initials(fullName: string): string {
  if (!fullName) return '?';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Paleta de colores disponible para asignar a clientes/servicios. */
export const PALETTE_COLORS = [
  '#c9687a',
  '#b8975a',
  '#5a9478',
  '#5a7eb8',
  '#7c6bb0',
  '#c4853a',
  '#5a8fa0',
  '#9a6b8a',
] as const;

/** Mapa de color sólido -> { fondo claro, color de texto } para usar en chips/badges suaves. */
const AVATAR_SOFT_MAP: Record<string, { bg: string; color: string }> = {
  '#c9687a': { bg: '#fdf0f2', color: '#c9687a' },
  '#b8975a': { bg: '#fdf6ec', color: '#b8975a' },
  '#5a9478': { bg: '#eef6f1', color: '#5a9478' },
  '#5a7eb8': { bg: '#eef2fb', color: '#5a7eb8' },
  '#7c6bb0': { bg: '#f3f0fb', color: '#7c6bb0' },
  '#c4853a': { bg: '#fef4e8', color: '#c4853a' },
  '#5a8fa0': { bg: '#eef5f7', color: '#5a8fa0' },
  '#9a6b8a': { bg: '#f8f0f5', color: '#9a6b8a' },
};

/**
 * Devuelve el par { bg, color } "suave" (fondo claro + texto del color) para un color base.
 * Útil para chips y badges donde no se quiere el color sólido a pantalla completa.
 */
export function softAvatarColors(hex: string): { bg: string; color: string } {
  return AVATAR_SOFT_MAP[hex] ?? AVATAR_SOFT_MAP['#c9687a'];
}

/** Capitaliza la primera letra de un string. */
export function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
