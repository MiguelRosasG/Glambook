/**
 * Tipos relacionados con la entidad Servicio (ej. "Manicura francesa", 60min, 25€).
 */

export interface Service {
  id: string;
  name: string;
  duration: number; // minutos
  price: number; // en la moneda configurada (por defecto €)
  color: string;
  active: boolean;
}

export type NewServiceInput = Omit<Service, 'id'>;
export type UpdateServiceInput = Partial<NewServiceInput> & { id: string };

/**
 * Fila tal cual se almacena en Supabase (snake_case == camelCase aquí,
 * no hay diferencia de nombres en esta tabla).
 */
export interface ServiceRow {
  id: string;
  name: string;
  duration: number;
  price: number;
  color: string;
  active: boolean;
}
