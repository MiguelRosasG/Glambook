/**
 * Tipos relacionados con la entidad Cliente.
 */

export type ClientAvailability = 'any' | 'morning' | 'afternoon';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  color: string;
  availability: ClientAvailability;
  repeatInterval: number | null;
  /** Fecha de nacimiento en formato YYYY-MM-DD, o null si no se ha indicado */
  birthday: string | null;
  tags: string[];
  createdAt: number;
}

/**
 * Datos necesarios para crear un cliente nuevo (sin id ni createdAt,
 * que los genera el servicio).
 */
export type NewClientInput = Omit<Client, 'id' | 'createdAt'>;

/**
 * Datos parciales para actualizar un cliente existente.
 */
export type UpdateClientInput = Partial<NewClientInput> & { id: string };

/**
 * Fila tal cual se almacena en Supabase (snake_case).
 */
export interface ClientRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  color: string;
  availability: ClientAvailability;
  repeat_interval: number | null;
  birthday: string | null;
  tags: string[];
  created_at: number;
}
