/**
 * Tipos de la entidad Profesional (miembro del equipo del negocio).
 *
 * Nivel A del multi-empleado: la profesional es un RECURSO del negocio (sin
 * login propio). Se le asignan citas y bloqueos (`employeeId`), la agenda se
 * filtra por ella y los solapes se comprueban por profesional. Un negocio sin
 * equipo no ve nada de esto (la app se comporta como siempre).
 */

export interface Employee {
  id: string;
  name: string;
  color: string;
  /** Inactiva = no aparece al crear citas ni en los filtros (histórico intacto). */
  active: boolean;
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
  created_at: number;
}
