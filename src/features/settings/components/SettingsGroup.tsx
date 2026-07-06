import type { ReactNode } from 'react';

/** Tarjeta blanca que agrupa varias <SettingsRow> con divisores entre ellas (estilo ajustes iOS). */
export function SettingsGroup({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-glam-lg border border-border bg-bg-2 shadow-glam">
      {children}
    </div>
  );
}
