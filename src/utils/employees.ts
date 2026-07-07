/**
 * Utilidades del equipo (profesionales). La regla central de agenda:
 *
 * Dos ocupaciones (citas o bloqueos) compiten por el mismo hueco solo si
 * comparten agenda. `null`/`undefined` (sin asignar) representa a TODO el
 * negocio: choca con todas. Dos ids distintos son agendas independientes
 * (dos citas a la misma hora con distinta profesional son válidas).
 *
 * Con esta regla, un negocio sin equipo (todo null) se comporta exactamente
 * como antes de existir la feature: todo choca con todo.
 */
export function occupiesSameAgenda(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  return !a || !b || a === b;
}

/** Nombre corto para chips y etiquetas: "María José Ruiz" -> "María José". */
export function employeeShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.length > 2 ? `${parts[0]} ${parts[1]}` : parts[0] ?? '';
}
