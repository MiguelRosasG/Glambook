interface CancellationStatsProps {
  cancelledCount: number;
  noshowCount: number;
}

/** Tarjetas pequeñas con el total histórico de cancelaciones y no-shows. */
export function CancellationStats({ cancelledCount, noshowCount }: CancellationStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <div className="rounded-glam-lg border border-border bg-bg-2 p-3 text-center shadow-glam">
        <div className="font-display text-[18px] font-bold text-red">{cancelledCount}</div>
        <div className="mt-0.5 text-[11px] font-semibold text-text-3">Canceladas</div>
      </div>
      <div className="rounded-glam-lg border border-border bg-bg-2 p-3 text-center shadow-glam">
        <div className="font-display text-[18px] font-bold text-text-2">{noshowCount}</div>
        <div className="mt-0.5 text-[11px] font-semibold text-text-3">No shows</div>
      </div>
    </div>
  );
}
