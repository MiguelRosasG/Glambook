import { create } from 'zustand';
import type { Employee, NewEmployeeInput, UpdateEmployeeInput } from '@/types';
import { buildNewEmployee, applyEmployeeUpdate, pushEmployee, deleteEmployeeRemote } from '@/services/employeesService';
import { persistDB } from './persistDB';

interface EmployeesState {
  employees: Employee[];
  setEmployees: (employees: Employee[]) => void;
  getEmployee: (id: string) => Employee | undefined;
  addEmployee: (input: NewEmployeeInput) => Employee;
  updateEmployee: (update: UpdateEmployeeInput) => void;
  removeEmployee: (id: string) => void;
  /**
   * Profesionales activas, para el filtro de agenda y el selector de cita.
   * ⚠️ NUNCA llamar dentro de un selector useEmployeesStore((s) => s.activeEmployees()):
   * crea un array nuevo cada vez y provoca un bucle infinito de renders.
   * Lee `employees` con el selector y filtra con .filter(e => e.active) en el componente.
   */
  activeEmployees: () => Employee[];
}

export const useEmployeesStore = create<EmployeesState>((set, get) => ({
  employees: [],

  setEmployees: (employees) => {
    set({ employees });
    persistDB({ employees });
  },

  getEmployee: (id) => get().employees.find((e) => e.id === id),

  activeEmployees: () => get().employees.filter((e) => e.active),

  addEmployee: (input) => {
    const employee = buildNewEmployee(input);
    const employees = [...get().employees, employee];
    set({ employees });
    persistDB({ employees });
    void pushEmployee(employee);
    return employee;
  },

  updateEmployee: (update) => {
    const existing = get().getEmployee(update.id);
    if (!existing) {
      console.warn('[useEmployeesStore] updateEmployee: profesional no encontrada', update.id);
      return;
    }
    const updated = applyEmployeeUpdate(existing, update);
    const employees = get().employees.map((e) => (e.id === updated.id ? updated : e));
    set({ employees });
    persistDB({ employees });
    void pushEmployee(updated);
  },

  removeEmployee: (id) => {
    const employees = get().employees.filter((e) => e.id !== id);
    set({ employees });
    persistDB({ employees });
    void deleteEmployeeRemote(id);
  },
}));
