import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Estado vacío reutilizable: "Sin citas hoy", "Sin clientes", "Sin resultados"... */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
      <div className="text-text-3">{icon}</div>
      <h3 className="font-display text-[16px] font-bold text-text">{title}</h3>
      {description && <p className="text-[13px] text-text-3">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
