/**
 * Tipos del Bloqueo de tiempo: una franja de la agenda marcada como ocupada
 * que NO es una cita (comida, médico, recados...). No tiene clienta, servicio
 * ni precio, y no cuenta para ingresos, estadísticas ni recordatorios. Se
 * guarda solo en local (localStorage + copias); no se sincroniza con Supabase.
 */
export interface TimeBlock {
  id: string;
  /**
   * Fecha del bloqueo (YYYY-MM-DD). En un bloqueo puntual (recurrence null) es el
   * día concreto. En uno recurrente, la fecha DESDE la que aplica.
   */
  date: string;
  /** Hora de inicio, formato HH:MM */
  start: string;
  /** Hora de fin, formato HH:MM */
  end: string;
  /** Motivo libre del bloqueo (p. ej. "Comida"). */
  reason: string;
  /**
   * Repetición semanal. `null` = puntual (solo el día `date`). Un array de días
   * (0=Dom .. 6=Sáb, como Date.getDay()) = se repite esos días desde `date` en
   * adelante. "Cada día" se guarda como [0,1,2,3,4,5,6].
   */
  recurrence: number[] | null;
  /**
   * Profesional a la que bloquea (id de Employee). null = bloquea a TODO el
   * negocio (comida del local, cierre...); con id, solo ocupa su agenda.
   */
  employeeId: string | null;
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
  /** Repetición semanal (ver TimeBlock.recurrence). Columna jsonb, null = puntual. */
  recurrence: number[] | null;
  employee_id: string | null;
  created_at: number;
}
