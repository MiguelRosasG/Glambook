import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  valueClass?: string;
  sub?: string;
  badge?: ReactNode;
  children?: ReactNode;
}

/** Tarjeta KPI reutilizable (misma en móvil y escritorio): etiqueta, cifra grande y subtítulo. */
export function StatCard({ label, value, valueClass = 'text-text', sub, badge, children }: StatCardProps) {
  return (
    <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-text-3">{label}</div>
        {badge}
      </div>
      <div className={['mt-1.5 font-display text-[22px] font-bold leading-tight tabular-nums', valueClass].join(' ')}>
        {value}
      </div>
      {sub && <div className="mt-1 truncate text-[12px] text-text-3">{sub}</div>}
      {children}
    </div>
  );
}
