import { useState, useEffect, useMemo } from 'react';
import { IconTrash } from '@tabler/icons-react';
import { Drawer, Button, Input, SelectMenu, confirmAction, type SelectMenuOption } from '@/components/ui';
import { useBlocksStore } from '@/store/useBlocksStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useWorkingHours } from '@/hooks/useWorkingHours';
import { timeToMinutes } from '@/utils/dateUtils';
import { blocksForDate } from '@/utils/blocks';
import { occupiesSameAgenda } from '@/utils/employees';
import { toast } from '@/store/useToastStore';
import type { TimeBlock } from '@/types';

interface BlockFormDrawerProps {
  open: boolean;
  onClose: () => void;
  date: string;
  editingBlock?: TimeBlock | null;
  /** Hora inicial sugerida al crear (p. ej. el inicio del hueco tocado). */
  initialStart?: string;
  /** Profesional prerellenada al crear (ej. el filtro activo de la agenda). */
  initialEmployeeId?: string | null;
}

const QUICK_REASONS = ['Comida', 'Descanso', 'Médico', 'Recados', 'Personal'];

/** Días de la semana en orden de lectura (Lun→Dom); `n` es el getDay() (0=Dom). */
const WEEKDAYS = [
  { n: 1, label: 'L' }, { n: 2, label: 'M' }, { n: 3, label: 'X' },
  { n: 4, label: 'J' }, { n: 5, label: 'V' }, { n: 6, label: 'S' }, { n: 0, label: 'D' },
];

type RepeatMode = 'none' | 'daily' | 'custom';

/**
 * Drawer para crear, editar o quitar un bloqueo de tiempo (franja ocupada que
 * no es una cita). Las horas se eligen entre los slots del horario laboral del
 * día; el motivo tiene atajos rápidos y texto libre.
 */
export function BlockFormDrawer({ open, onClose, date, editingBlock, initialStart, initialEmployeeId }: BlockFormDrawerProps) {
  const addBlock = useBlocksStore((s) => s.addBlock);
  const updateBlock = useBlocksStore((s) => s.updateBlock);
  const removeBlock = useBlocksStore((s) => s.removeBlock);
  const { getAvailableTimeSlots } = useWorkingHours();
  const appointments = useAppointmentsStore((s) => s.appointments);
  const blocks = useBlocksStore((s) => s.blocks);
  const allEmployees = useEmployeesStore((s) => s.employees);
  const slots = getAvailableTimeSlots(date);

  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none');
  const [weekdays, setWeekdays] = useState<number[]>([]);
  // '' = bloquea a todo el negocio; un id = solo a esa profesional.
  const [employeeId, setEmployeeId] = useState('');

  // Selector de profesional solo si hay equipo (incluye a la inactiva del
  // bloqueo editado para no perder su asignación al abrir).
  const selectableEmployees = allEmployees.filter((e) => e.active || e.id === employeeId);
  const employeeOptions = [
    { value: '', label: 'Todo el negocio' },
    ...selectableEmployees.map((e) => ({ value: e.id, label: e.name })),
  ];

  // Franjas ya ocupadas ese día, para no dejar crear ni preseleccionar un
  // bloqueo que las pise. Dos reglas distintas a propósito:
  // - CITAS de la misma agenda (occupiesSameAgenda): un bloqueo nunca se crea
  //   encima de una cita a la que afecta; primero se resuelve la cita.
  // - OTROS BLOQUEOS solo si son del MISMO ámbito exacto (dos generales, o dos
  //   de la misma profesional): eso evita duplicados. Ámbitos distintos pueden
  //   convivir: un bloqueo general del negocio puede pisar el personal de María
  //   (está doblemente no disponible, no es contradicción).
  const busyRanges = useMemo(() => {
    const forEmployee = employeeId || null;
    const appts = appointments
      .filter(
        (a) =>
          a.date === date &&
          a.status !== 'cancelled' &&
          a.status !== 'noshow' &&
          occupiesSameAgenda(a.employeeId, forEmployee),
      )
      .map((a) => ({ start: timeToMinutes(a.time), end: timeToMinutes(a.time) + (a.duration || 60) }));
    const blks = blocksForDate(blocks, date)
      .filter((b) => b.id !== editingBlock?.id && (b.employeeId ?? null) === forEmployee)
      .map((b) => ({ start: timeToMinutes(b.start), end: timeToMinutes(b.end) }));
    return [...appts, ...blks];
  }, [appointments, blocks, date, editingBlock, employeeId]);

  const isFree = (min: number) => !busyRanges.some((r) => min >= r.start && min < r.end);
  const overlapsBusy = (s: number, e: number) => busyRanges.some((r) => s < r.end && e > r.start);
  // Primer inicio ocupado a partir de `min`: tope hasta donde puede llegar el fin.
  const nextBusyStartAfter = (min: number) =>
    busyRanges.filter((r) => r.start > min).reduce((acc, r) => Math.min(acc, r.start), Infinity);

  // Devuelve el mejor fin por defecto para un inicio dado: hasta 1h después,
  // pero nunca pasada la siguiente cita/bloqueo.
  function defaultEndFor(startMin: number): string {
    const cap = nextBusyStartAfter(startMin);
    const target = Math.min(startMin + 60, cap);
    const choices = slots.filter((sl) => {
      const m = timeToMinutes(sl);
      return m > startMin && m <= cap;
    });
    return [...choices].reverse().find((sl) => timeToMinutes(sl) <= target) ?? choices[0] ?? '';
  }

  useEffect(() => {
    if (!open) return;
    if (editingBlock) {
      setStart(editingBlock.start);
      setEnd(editingBlock.end);
      setReason(editingBlock.reason);
      setEmployeeId(editingBlock.employeeId ?? '');
      const rec = editingBlock.recurrence;
      if (!rec || rec.length === 0) {
        setRepeatMode('none');
        setWeekdays([]);
      } else if (rec.length === 7) {
        setRepeatMode('daily');
        setWeekdays([]);
      } else {
        setRepeatMode('custom');
        setWeekdays(rec);
      }
      return;
    }
    setEmployeeId(initialEmployeeId ?? '');
    const freeStarts = slots.slice(0, -1).filter((sl) => isFree(timeToMinutes(sl)));
    const candidate = initialStart && freeStarts.includes(initialStart) ? initialStart : freeStarts[0] ?? '';
    setStart(candidate);
    setEnd(candidate ? defaultEndFor(timeToMinutes(candidate)) : '');
    setReason('');
    setRepeatMode('none');
    setWeekdays([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingBlock, initialStart, initialEmployeeId]);

  const startMin = start ? timeToMinutes(start) : 0;
  const cap = nextBusyStartAfter(startMin);
  // El inicio solo puede ser un slot libre (excluido el último, que no deja sitio).
  const startOptions: SelectMenuOption[] = slots
    .slice(0, -1)
    .filter((s) => isFree(timeToMinutes(s)))
    .map((s) => ({ value: s, label: s }));
  // El fin no puede pasar de la siguiente cita/bloqueo.
  const endOptions: SelectMenuOption[] = slots
    .filter((s) => {
      const m = timeToMinutes(s);
      return m > startMin && m <= cap;
    })
    .map((s) => ({ value: s, label: s }));

  function handleStartChange(v: string) {
    setStart(v);
    const vMin = timeToMinutes(v);
    // Reajusta el fin si queda fuera del rango válido tras cambiar el inicio.
    if (!end || timeToMinutes(end) <= vMin || timeToMinutes(end) > nextBusyStartAfter(vMin)) {
      setEnd(defaultEndFor(vMin));
    }
  }

  function handleSave() {
    if (!start || !end) {
      toast('Indica la hora de inicio y de fin', 'error');
      return;
    }
    if (timeToMinutes(end) <= timeToMinutes(start)) {
      toast('La hora de fin debe ser posterior al inicio', 'error');
      return;
    }
    if (overlapsBusy(timeToMinutes(start), timeToMinutes(end))) {
      toast('Ese rango se solapa con una cita o bloqueo', 'error');
      return;
    }
    if (repeatMode === 'custom' && weekdays.length === 0) {
      toast('Elige al menos un día de la semana', 'error');
      return;
    }
    const recurrence: number[] | null =
      repeatMode === 'none' ? null : repeatMode === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : [...weekdays].sort();
    // Al editar un recurrente se conserva su fecha de inicio original; al crear,
    // la fecha del día visto (desde la que empieza a aplicar).
    const data = {
      date: editingBlock ? editingBlock.date : date,
      start,
      end,
      reason: reason.trim(),
      recurrence,
      employeeId: employeeId || null,
    };
    if (editingBlock) {
      updateBlock({ id: editingBlock.id, ...data });
      toast('Bloqueo actualizado', 'success');
    } else {
      addBlock(data);
      toast(recurrence ? 'Bloqueo recurrente creado 🔁' : 'Hueco bloqueado 🔒', 'success');
    }
    onClose();
  }

  function toggleWeekday(n: number) {
    setWeekdays((w) => (w.includes(n) ? w.filter((d) => d !== n) : [...w, n]));
  }

  function handleDelete() {
    if (!editingBlock) return;
    confirmAction({
      title: '¿Quitar este bloqueo?',
      message: 'La franja volverá a quedar libre.',
      confirmLabel: 'Quitar',
      confirmStyle: 'danger',
      onConfirm: () => {
        removeBlock(editingBlock.id);
        toast('Bloqueo eliminado', 'success');
        onClose();
      },
    });
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editingBlock ? 'Editar bloqueo' : 'Bloquear hueco'}
      footer={
        <div className="flex w-full gap-2.5">
          {editingBlock && (
            <Button variant="danger" onClick={handleDelete} title="Quitar bloqueo">
              <IconTrash size={16} />
            </Button>
          )}
          <Button variant="primary" block onClick={handleSave}>
            {editingBlock ? 'Guardar' : 'Bloquear'}
          </Button>
        </div>
      }
    >
      {selectableEmployees.length > 0 && (
        <SelectMenu
          label="Para quién"
          value={employeeId}
          onChange={setEmployeeId}
          options={employeeOptions}
        />
      )}

      <div className="mb-3.5 grid grid-cols-2 gap-3 [&>div]:mb-0">
        <SelectMenu
          variant="sheet"
          optionAlign="center"
          label="Desde"
          value={start}
          onChange={handleStartChange}
          options={startOptions}
          placeholder="—"
        />
        <SelectMenu
          variant="sheet"
          optionAlign="center"
          label="Hasta"
          value={end}
          onChange={setEnd}
          options={endOptions}
          placeholder="—"
        />
      </div>

      <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">Motivo</label>
      <div className="mb-2.5 flex flex-wrap gap-2">
        {QUICK_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setReason(r)}
            className={[
              'rounded-glam border-[1.5px] px-3 py-1.5 text-[13px] font-bold transition-colors',
              reason === r ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2',
            ].join(' ')}
          >
            {r}
          </button>
        ))}
      </div>
      <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo del bloqueo (opcional)" />

      <label className="mb-1.5 mt-4 block text-[12px] font-bold uppercase tracking-wide text-text-2">Repetir</label>
      <div className="flex gap-2">
        {([['none', 'No se repite'], ['daily', 'Cada día'], ['custom', 'Días']] as const).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            onClick={() => setRepeatMode(mode)}
            className={[
              'flex-1 rounded-glam border-[1.5px] px-2 py-2 text-[13px] font-bold transition-colors',
              repeatMode === mode ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>
      {repeatMode === 'custom' && (
        <div className="mt-2.5 flex justify-between gap-1.5">
          {WEEKDAYS.map(({ n, label }) => (
            <button
              key={n}
              type="button"
              onClick={() => toggleWeekday(n)}
              aria-pressed={weekdays.includes(n)}
              className={[
                'flex h-9 flex-1 items-center justify-center rounded-glam text-[13px] font-bold transition-colors',
                weekdays.includes(n) ? 'bg-rose text-white' : 'bg-bg-3 text-text-2',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {repeatMode !== 'none' && (
        <p className="mt-2 text-[12px] text-text-3">Se aplicará desde este día en adelante.</p>
      )}
    </Drawer>
  );
}
