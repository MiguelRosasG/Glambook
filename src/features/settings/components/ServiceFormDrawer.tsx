import { useState, useEffect } from 'react';
import { IconTrash } from '@tabler/icons-react';
import { Drawer, Button, Input } from '@/components/ui';
import type { Service } from '@/types';
import { PALETTE_COLORS } from '@/utils/formatters';

interface ServiceFormDrawerProps {
  open: boolean;
  editingService: Service | null;
  onClose: () => void;
  onSave: (input: { name: string; duration: number; price: number; color: string; active: boolean }) => void;
  onDelete: (service: Service) => void;
}

/** Drawer de creación/edición de servicio, con selector de color y toggle de activo. */
export function ServiceFormDrawer({ open, editingService, onClose, onSave, onDelete }: ServiceFormDrawerProps) {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(60);
  const [price, setPrice] = useState(0);
  const [color, setColor] = useState<string>(PALETTE_COLORS[0]);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (editingService) {
      setName(editingService.name);
      setDuration(editingService.duration);
      setPrice(editingService.price);
      setColor(editingService.color);
      setActive(editingService.active);
    } else {
      setName('');
      setDuration(60);
      setPrice(0);
      setColor(PALETTE_COLORS[0]);
      setActive(true);
    }
  }, [editingService, open]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editingService ? 'Editar servicio' : 'Nuevo servicio'}
      footer={
        <>
          <Button variant="primary" block onClick={() => onSave({ name, duration, price, color, active })}>
            Guardar
          </Button>
          {editingService && (
            <Button variant="danger" onClick={() => onDelete(editingService)}>
              <IconTrash size={16} />
            </Button>
          )}
        </>
      }
    >
      <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} placeholder="Manicura francesa" />

      <div className="grid grid-cols-2 gap-3">
        <Input label="Duración (min)" type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
        <Input label="Precio" type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
      </div>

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
        <span className="text-[14px] font-semibold text-text">Activo (aparece al crear citas)</span>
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
