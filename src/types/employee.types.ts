/**
 * Tipos de la entidad Profesional (miembro del equipo del negocio).
 *
 * Nivel A del multi-empleado: la profesional es un RECURSO del negocio (sin
 * login propio). Se le asignan citas y bloqueos (`employeeId`), la agenda se
 * filtra por ella y los solapes se comprueban por profesional. Un negocio sin
 * equipo no ve nada de esto (la app se comporta como siempre).
 */

import type { WorkingHours } from './config.types';

export interface Employee {
  id: string;
  name: string;
  color: string;
  /** Inactiva = no aparece al crear citas ni en los filtros (histórico intacto). */
  active: boolean;
  /** Horario propio de la profesional. null = hereda el horario del negocio.
   * Gobierna qué huecos ofrece la reserva online para esta persona. */
  workingHours: WorkingHours | null;
  createdAt: number;
}

export type NewEmployeeInput = Omit<Employee, 'id' | 'createdAt'>;
export type UpdateEmployeeInput = Partial<NewEmployeeInput> & { id: string };

/** Fila tal cual se almacena en Supabase (snake_case). */
export interface EmployeeRow {
  id: string;
  name: string;
  color: string;
  active: boolean;
  working_hours: WorkingHours | null;
  created_at: number;
}
