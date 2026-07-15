import { useState, useEffect } from 'react';
import { IconTrash } from '@tabler/icons-react';
import { Drawer, Button, Input } from '@/components/ui';
import { WorkingHoursGrid } from './WorkingHoursEditor';
import { useConfigStore } from '@/store/useConfigStore';
import type { Employee, WorkingHours } from '@/types';
import { PALETTE_COLORS } from '@/utils/formatters';

interface EmployeeFormDrawerProps {
  open: boolean;
  editingEmployee: Employee | null;
  onClose: () => void;
  onSave: (input: { name: string; color: string; active: boolean; workingHours: WorkingHours | null }) => void;
  onDelete: (employee: Employee) => void;
}

/** Drawer de alta/edición de profesional: color, activa y horario propio opcional. */
export function EmployeeFormDrawer({ open, editingEmployee, onClose, onSave, onDelete }: EmployeeFormDrawerProps) {
  const businessHours = useConfigStore((s) => s.config.workingHours);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(PALETTE_COLORS[0]);
  const [active, setActive] = useState(true);
  const [ownHours, setOwnHours] = useState(false);
  const [hours, setHours] = useState<WorkingHours>(businessHours);

  useEffect(() => {
    if (editingEmployee) {
      setName(editingEmployee.name);
      setColor(editingEmployee.color);
      setActive(editingEmployee.active);
      setOwnHours(editingEmployee.workingHours !== null);
      setHours(editingEmployee.workingHours ?? businessHours);
    } else {
      setName('');
      setColor(PALETTE_COLORS[0]);
      setActive(true);
      setOwnHours(false);
      setHours(businessHours);
    }
  }, [editingEmployee, open, businessHours]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editingEmployee ? 'Editar profesional' : 'Nueva profesional'}
      footer={
        <>
          <Button
            variant="primary"
            block
            onClick={() => onSave({ name: name.trim(), color, active, workingHours: ownHours ? hours : null })}
          >
            Guardar
          </Button>
          {editingEmployee && (
            <Button variant="danger" onClick={() => onDelete(editingEmployee)}>
              <IconTrash size={16} />
            </Button>
          )}
        </>
      }
    >
      <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} placeholder="María López" />

      <div className="mb-3.5">
        <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">Color</label>
        <div className="flex flex-wrap gap-2">
          {PALETTE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={['h-8 w-8 rounded-full transition-transform', color === c ? 'scale-110 ring-2 ring-offset-2 ring-text' : ''].join(' ')}
              style={{ background: c }}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>
      </div>

      <button
        onClick={() => setActive((a) => !a)}
        className="mb-3.5 flex w-full items-center justify-between rounded-glam border border-border bg-bg-3 px-3.5 py-3"
      >
        <span className="text-[14px] font-semibold text-text">Activa (aparece en agenda y citas)</span>
        <span className={['h-5 w-9 rounded-full transition-colors', active ? 'bg-rose' : 'bg-bg-4'].join(' ')}>
          <span
            className={['block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform', active ? 'translate-x-4.5' : 'translate-x-0.5'].join(' ')}
          />
        </span>
      </button>

      <button
        onClick={() => setOwnHours((v) => !v)}
        className="flex w-full items-center justify-between rounded-glam border border-border bg-bg-3 px-3.5 py-3"
      >
        <span className="min-w-0 pr-3 text-left">
          <span className="block text-[14px] font-semibold text-text">Horario propio</span>
          <span className="mt-0.5 block text-[12px] text-text-3">
            {ownHours ? 'Usa su propio horario' : 'Hereda el horario del negocio'}
          </span>
        </span>
        <span className={['h-5 w-9 shrink-0 rounded-full transition-colors', ownHours ? 'bg-rose' : 'bg-bg-4'].join(' ')}>
          <span
            className={['block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform', ownHours ? 'translate-x-4.5' : 'translate-x-0.5'].join(' ')}
          />
        </span>
      </button>

      {ownHours && (
        <div className="mt-3">
          <WorkingHoursGrid value={hours} onChange={setHours} />
          <p className="mt-2 text-[11px] text-text-3">
            La reserva online solo ofrecerá huecos de esta persona dentro de su horario.
          </p>
        </div>
      )}
    </Drawer>
  );
}
