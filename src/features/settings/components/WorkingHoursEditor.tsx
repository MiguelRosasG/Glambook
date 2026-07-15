import { useConfigStore } from '@/store/useConfigStore';
import type { DayKey, WorkingHours } from '@/types';

const DAY_LABELS: Record<DayKey, string> = {
  Mon: 'Lunes',
  Tue: 'Martes',
  Wed: 'Miércoles',
  Thu: 'Jueves',
  Fri: 'Viernes',
  Sat: 'Sábado',
  Sun: 'Domingo',
};

const DAY_ORDER: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Rejilla CONTROLADA de horarios por día (abierto/cerrado + apertura/cierre).
 * Recibe el valor y notifica cambios; la usa tanto el horario del negocio como
 * el horario propio de cada profesional.
 */
export function WorkingHoursGrid({ value, onChange }: { value: WorkingHours; onChange: (next: WorkingHours) => void }) {
  function updateDay(day: DayKey, patch: Partial<WorkingHours[DayKey]>) {
    onChange({ ...value, [day]: { ...value[day], ...patch } });
  }

  return (
    <div className="flex flex-col gap-2">
      {DAY_ORDER.map((day) => {
        const cfg = value[day];
        return (
          <div key={day} className="flex items-center gap-2.5 rounded-glam border border-border bg-bg-2 px-3 py-2.5">
            <button
              onClick={() => updateDay(day, { open: !cfg.open })}
              className={['flex h-5 w-9 shrink-0 items-center rounded-full transition-colors', cfg.open ? 'bg-green' : 'bg-bg-4'].join(' ')}
            >
              <span
                className={['block h-4 w-4 rounded-full bg-white transition-transform', cfg.open ? 'translate-x-4.5' : 'translate-x-0.5'].join(' ')}
              />
            </button>
            <span className="shrink-0 text-[13px] font-semibold text-text">{DAY_LABELS[day]}</span>
            {cfg.open ? (
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <input
                  type="time"
                  value={cfg.start}
                  onChange={(e) => updateDay(day, { start: e.target.value })}
                  className="min-w-0 flex-1 rounded-glam border border-border-2 bg-bg-3 px-1.5 py-1.5 text-[12px] text-text"
                />
                <span className="shrink-0 text-[12px] text-text-3">–</span>
                <input
                  type="time"
                  value={cfg.end}
                  onChange={(e) => updateDay(day, { end: e.target.value })}
                  className="min-w-0 flex-1 rounded-glam border border-border-2 bg-bg-3 px-1.5 py-1.5 text-[12px] text-text"
                />
              </div>
            ) : (
              <span className="flex-1 text-right text-[12px] text-text-3">Cerrado</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Editor de los horarios del NEGOCIO (atado al store de config). */
export function WorkingHoursEditor() {
  const workingHours = useConfigStore((s) => s.config.workingHours);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  return <WorkingHoursGrid value={workingHours} onChange={(next) => updateConfig({ workingHours: next })} />;
}
