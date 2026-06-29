import { Drawer, Button, Input, Textarea, DateField } from '@/components/ui';
import { useClientForm } from '../hooks/useClientForm';
import { PALETTE_COLORS } from '@/utils/formatters';
import type { Client, ClientAvailability } from '@/types';

interface ClientFormDrawerProps {
  open: boolean;
  onClose: () => void;
  editingClient?: Client | null;
  /** Nombre prerellenado al abrir el formulario (ej. desde el buscador de la cita). */
  initialName?: string;
  /** Se invoca con la clienta guardada. Útil para seleccionarla en quien abrió el drawer. */
  onSaved?: (client: Client) => void;
}

const AVAILABILITY_OPTIONS: { value: ClientAvailability; label: string }[] = [
  { value: 'any', label: 'Cualquiera' },
  { value: 'morning', label: 'Mañanas' },
  { value: 'afternoon', label: 'Tardes' },
];

/** Drawer de creación/edición de cliente, con selector de color y disponibilidad horaria. */
export function ClientFormDrawer({ open, onClose, editingClient, initialName, onSaved }: ClientFormDrawerProps) {
  const form = useClientForm({
    editingClient,
    initialName,
    onSaved: (client) => {
      onSaved?.(client);
      onClose();
    },
  });

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={editingClient ? 'Editar cliente' : 'Nuevo cliente'}
      footer={
        <Button variant="primary" block onClick={form.save}>
          Guardar
        </Button>
      }
    >
      <Input label="Nombre" value={form.name} onChange={(e) => form.setName(e.target.value)} placeholder="Nombre completo" />
      <Input label="Teléfono" value={form.phone} onChange={(e) => form.setPhone(e.target.value)} placeholder="612345678" />
      <Input label="Email" type="email" value={form.email} onChange={(e) => form.setEmail(e.target.value)} placeholder="correo@ejemplo.com" />
      <Textarea label="Notas" value={form.notes} onChange={(e) => form.setNotes(e.target.value)} placeholder="Alergias, preferencias..." />
      <DateField
        label="Fecha de cumpleaños"
        value={form.birthday}
        onChange={form.setBirthday}
        placeholder="Sin fecha"
        clearable
        hint="Solo se usa para recordarte su cumpleaños en el dashboard"
      />

      <div className="mb-3.5">
        <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">Disponibilidad</label>
        <div className="flex gap-2">
          {AVAILABILITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => form.setAvailability(opt.value)}
              className={[
                'flex-1 rounded-glam border-[1.5px] py-2 text-[13px] font-bold transition-colors',
                form.availability === opt.value ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3.5">
        <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">Color</label>
        <div className="flex flex-wrap gap-2">
          {PALETTE_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => form.setColor(c)}
              className={['h-8 w-8 rounded-full transition-transform', form.color === c ? 'scale-110 ring-2 ring-offset-2 ring-text' : ''].join(' ')}
              style={{ background: c }}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>
      </div>
    </Drawer>
  );
}
