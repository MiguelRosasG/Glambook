interface TopListItem {
  id: string;
  name: string;
  color: string;
  /** Valor principal a mostrar (nº de citas o importe ya formateado). */
  valueLabel: string;
  /** Para la barra de progreso relativa al máximo del grupo. */
  rawValue: number;
}

interface TopListProps {
  title: string;
  items: TopListItem[];
  emptyText: string;
}

/** Lista de "top N" con barra de progreso relativa, reutilizada para servicios y clientes. */
export function TopList({ title, items, emptyText }: TopListProps) {
  const maxValue = Math.max(...items.map((i) => i.rawValue), 1);

  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
      <h3 className="mb-3 text-[13px] font-bold text-text">{title}</h3>
      {items.length === 0 ? (
        <p className="text-[12px] text-text-3">{emptyText}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-center gap-3 rounded-glam bg-bg-3 px-3 py-2.5">
              <span className="w-4 shrink-0 text-[12px] font-bold text-text-3">{idx + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="truncate text-[13px] font-semibold text-text">{item.name}</span>
                  <span className="ml-2 shrink-0 text-[13px] font-bold text-text-2">{item.valueLabel}</span>
                </div>
                <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-bg-4">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${(item.rawValue / maxValue) * 100}%`,
                      background: 'linear-gradient(90deg, var(--color-rose), var(--color-gold))',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
