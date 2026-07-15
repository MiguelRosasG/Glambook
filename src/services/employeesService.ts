import type { Employee, EmployeeRow, NewEmployeeInput, UpdateEmployeeInput } from '@/types';
import { sbUpsert, sbDelete, sbSelectAll } from './supabaseRest';
import { enqueueOperation } from './syncQueueService';

/**
 * Servicio de Profesionales (equipo del negocio, migración 006).
 * Mismo patrón que servicesService.ts. La tabla `employees` puede no existir
 * aún si no se ha corrido el SQL; por eso performFullSync aísla su fetch
 * (igual que hizo con `blocks` en su día).
 */

function rowToEmployee(row: EmployeeRow): Employee {
  return {
    id: row.id,
    name: row.name,
    color: row.color || '#c9687a',
    active: row.active !== false,
    workingHours: row.working_hours ?? null,
    createdAt: row.created_at || Date.now(),
  };
}

function employeeToRow(employee: Employee): EmployeeRow {
  return {
    id: employee.id,
    name: employee.name,
    color: employee.color || '#c9687a',
    active: employee.active !== false,
    working_hours: employee.workingHours ?? null,
    created_at: employee.createdAt,
  };
}

export async function fetchEmployees(): Promise<Employee[]> {
  const rows = await sbSelectAll<EmployeeRow>('employees');
  return rows.map(rowToEmployee);
}

export async function pushEmployee(employee: Employee): Promise<void> {
  const row = employeeToRow(employee);
  if (!navigator.onLine) {
    enqueueOperation({ type: 'upsert', table: 'employees', row });
    return;
  }
  try {
    await sbUpsert('employees', row);
  } catch (e) {
    enqueueOperation({ type: 'upsert', table: 'employees', row });
    throw e;
  }
}

export async function deleteEmployeeRemote(id: string): Promise<void> {
  if (!navigator.onLine) {
    enqueueOperation({ type: 'delete', table: 'employees', id });
    return;
  }
  try {
    await sbDelete('employees', id);
  } catch (e) {
    enqueueOperation({ type: 'delete', table: 'employees', id });
    throw e;
  }
}

export function buildNewEmployee(input: NewEmployeeInput): Employee {
  return { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
}

export function applyEmployeeUpdate(existing: Employee, update: UpdateEmployeeInput): Employee {
  return { ...existing, ...update };
}
