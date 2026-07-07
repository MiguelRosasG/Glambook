import { useState, useEffect } from 'react';
import { IconTrash } from '@tabler/icons-react';
import { Drawer, Button, Input } from '@/components/ui';
import type { Employee } from '@/types';
import { PALETTE_COLORS } from '@/utils/formatters';

interface EmployeeFormDrawerProps {
  open: boolean;
  editingEmployee: Employee | null;
  onClose: () => void;
  onSave: (input: { name: string; color: string; active: boolean }) => void;
  onDelete: (employee: Employee) => void;
}

/** Drawer de alta/edición de profesional, con selector de color y toggle de activa. */
export function EmployeeFormDrawer({ open, editingEmployee, onClose, onSave, onDelete }: EmployeeFormDrawerProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(PALETTE_COLORS[0]);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (editingEmployee) {
      setName(editingEmployee.name);
      setColor(editingEmployee.color);
      setActive(editingEmployee.active);
    } else {
      setName('');
      setColor(PALETTE_COLORS[0]);
      setActive(true);
    }
  }, [editingEmployee, open]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editingEmployee ? 'Editar profesional' : 'Nueva profesional'}
      footer={
        <>
          <Button variant="primary" block onClick={() => onSave({ name: name.trim(), color, active })}>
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
        className="flex w-full items-center justify-between rounded-glam border border-border bg-bg-3 px-3.5 py-3"
      >
        <span className="text-[14px] font-semibold text-text">Activa (aparece en agenda y citas)</span>
        <span
          className={['h-5 w-9 rounded-full transition-colors', active ? 'bg-rose' : 'bg-bg-4'].join(' ')}
        >
          <span
            className={['block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform', active ? 'translate-x-4.5' : 'translate-x-0.5'].join(' ')}
          />
        </span>
      </button>
    </Drawer>
  );
}
