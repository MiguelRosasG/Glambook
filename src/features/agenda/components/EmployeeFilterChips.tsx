import { useEmployeesStore } from '@/store/useEmployeesStore';
import { employeeShortName } from '@/utils/employees';

interface EmployeeFilterChipsProps {
  /** null = todo el equipo. */
  value: string | null;
  onChange: (employeeId: string | null) => void;
}

/**
 * Fila de chips para filtrar la Agenda por profesional (patrón de la app móvil
 * de Fresha: se ve la agenda de una en una). Solo se pinta si hay equipo; un
 * negocio de una sola persona no ve nada.
 */
export function EmployeeFilterChips({ value, onChange }: EmployeeFilterChipsProps) {
  const employees = useEmployeesStore((s) => s.employees);
  const active = employees.filter((e) => e.active);
  if (active.length === 0) return null;

  return (
    <div className="flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]" role="tablist" aria-label="Filtrar por profesional">
      <button
        onClick={() => onChange(null)}
        role="tab"
        aria-selected={value === null}
        className={[
          'shrink-0 whitespace-nowrap rounded-full border-[1.5px] px-3 py-1.5 text-[12px] font-bold transition-colors',
          value === null ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2',
        ].join(' ')}
      >
        Todas
      </button>
      {active.map((e) => {
        const selected = value === e.id;
        return (
          <button
            key={e.id}
            onClick={() => onChange(selected ? null : e.id)}
            role="tab"
            aria-selected={selected}
            className={[
              'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] px-3 py-1.5 text-[12px] font-bold transition-colors',
              selected ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2',
            ].join(' ')}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: e.color }} />
            {employeeShortName(e.name)}
          </button>
        );
      })}
    </div>
  );
}
