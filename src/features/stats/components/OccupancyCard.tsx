interface OccupancyCardProps {
  /** Porcentaje 0-100, o null si no hay horario laboral configurado. */
  pct: number | null;
  bookedMinutes: number;
  availableMinutes: number;
}

function toHours(minutes: number): string {
  const h = minutes / 60;
  // Sin decimales si es entero; uno si no (p. ej. "12,5 h").
  return Number.isInteger(h) ? `${h}` : h.toFixed(1).replace('.', ',');
}

/**
 * Tarjeta de ocupación del mes: cuánto de tu jornada disponible está reservado.
 * Ayuda a decidir precio/marketing (un 40% sostenido = hay hueco que llenar).
 */
export function OccupancyCard({ pct, bookedMinutes, availableMinutes }: OccupancyCardProps) {
  if (pct === null) return null;

  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-bold text-text">Ocupación este mes</h3>
        <span className="font-display text-[18px] font-bold text-rose">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-bg-3">
        <div className="h-full rounded-full bg-rose" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 text-[11px] text-text-3">
        {toHours(bookedMinutes)} h reservadas de {toHours(availableMinutes)} h disponibles
      </div>
    </div>
  );
}
