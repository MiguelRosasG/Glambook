/**
 * Tipos del Bloqueo de tiempo: una franja de la agenda marcada como ocupada
 * que NO es una cita (comida, médico, recados...). No tiene clienta, servicio
 * ni precio, y no cuenta para ingresos, estadísticas ni recordatorios. Se
 * guarda solo en local (localStorage + copias); no se sincroniza con Supabase.
 */
export interface TimeBlock {
  id: string;
  /** Fecha del bloqueo, formato YYYY-MM-DD */
  date: string;
  /** Hora de inicio, formato HH:MM */
  start: string;
  /** Hora de fin, formato HH:MM */
  end: string;
  /** Motivo libre del bloqueo (p. ej. "Comida"). */
  reason: string;
  createdAt: number;
}

export type NewTimeBlockInput = Omit<TimeBlock, 'id' | 'createdAt'>;
export type UpdateTimeBlockInput = Partial<NewTimeBlockInput> & { id: string };

/**
 * Fila tal cual se almacena en Supabase (snake_case). `start`/`end` son
 * palabras reservadas en SQL, así que las columnas se llaman start_time/end_time.
 */
export interface BlockRow {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  reason: string;
  created_at: number;
}
