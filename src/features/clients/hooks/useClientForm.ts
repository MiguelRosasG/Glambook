import { useState } from 'react';
import type { Client, ClientAvailability } from '@/types';
import { useClientsStore } from '@/store/useClientsStore';
import { validateClientForm } from '@/utils/validators';
import { PALETTE_COLORS } from '@/utils/formatters';
import { toast } from '@/store/useToastStore';

interface UseClientFormOptions {
  editingClient?: Client | null;
  /** Nombre prerellenado, usado al crear una clienta desde el buscador del formulario de cita. */
  initialName?: string;
  onSaved?: (client: Client) => void;
}

/** Hook con el estado y guardado del formulario de cliente (crear/editar). */
export function useClientForm({ editingClient, initialName, onSaved }: UseClientFormOptions) {
  const addClient = useClientsStore((s) => s.addClient);
  const updateClient = useClientsStore((s) => s.updateClient);

  const [name, setName] = useState(editingClient?.name ?? initialName ?? '');
  const [phone, setPhone] = useState(editingClient?.phone ?? '');
  const [email, setEmail] = useState(editingClient?.email ?? '');
  const [notes, setNotes] = useState(editingClient?.notes ?? '');
  const [birthday, setBirthday] = useState(editingClient?.birthday ?? '');
  const [color, setColor] = useState(editingClient?.color ?? PALETTE_COLORS[0]);
  const [availability, setAvailability] = useState<ClientAvailability>(editingClient?.availability ?? 'any');

  function save(): boolean {
    const error = validateClientForm({ name, phone, email });
    if (error) {
      toast(error, 'error');
      return false;
    }

    if (editingClient) {
      updateClient({ id: editingClient.id, name, phone, email, notes, birthday: birthday || null, color, availability });
      toast('Cliente actualizado', 'success');
      onSaved?.({ ...editingClient, name, phone, email, notes, birthday: birthday || null, color, availability });
    } else {
      const client = addClient({
        name,
        phone,
        email,
        notes,
        birthday: birthday || null,
        color,
        availability,
        repeatInterval: null,
        tags: [],
      });
      toast('Cliente creado', 'success');
      onSaved?.(client);
    }
    return true;
  }

  return {
    name,
    phone,
    email,
    notes,
    birthday,
    color,
    availability,
    setName,
    setPhone,
    setEmail,
    setNotes,
    setBirthday,
    setColor,
    setAvailability,
    save,
  };
}
