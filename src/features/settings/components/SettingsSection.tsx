import type { ReactNode } from 'react';

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** Sección con título dentro de Ajustes, usada para agrupar cada bloque (negocio, servicios, horarios, tema). */
export function SettingsSection({ title, children, action }: SettingsSectionProps) {
  return (
    <section className="px-5">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-[12px] font-bold uppercase tracking-wide text-text-3">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
