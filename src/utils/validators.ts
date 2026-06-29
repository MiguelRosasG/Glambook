/**
 * Validadores de datos de formularios.
 *
 * Esta es la capa central de validación de la app. Cuando lleguemos a la
 * fase de "validaciones de datos" (ver README sección Roadmap), aquí es
 * donde se añadirán reglas más estrictas: formato de teléfono español,
 * longitud máxima de campos, sanitización, etc. Por ahora cubre solo lo
 * imprescindible para que ningún formulario guarde datos vacíos o corruptos.
 */

export interface ValidationResult {
  valid: boolean;
  /** Mensaje de error a mostrar al usuario, o cadena vacía si valid=true */
  error: string;
}

const ok: ValidationResult = { valid: true, error: '' };
const fail = (error: string): ValidationResult => ({ valid: false, error });

/** Un nombre de cliente o servicio no puede estar vacío ni ser solo espacios. */
export function validateRequiredText(value: string, fieldLabel: string): ValidationResult {
  if (!value || !value.trim()) return fail(`${fieldLabel} es obligatorio`);
  return ok;
}

/** Valida un teléfono español de 9 dígitos. Campo opcional: vacío es válido. */
export function validatePhone(phone: string): ValidationResult {
  if (!phone) return ok;
  const digits = phone.replace(/\D/g, '');
  if (digits.length !== 9) return fail('El teléfono debe tener 9 dígitos');
  return ok;
}

/** Valida un email con formato básico. Campo opcional: vacío es válido. */
export function validateEmail(email: string): ValidationResult {
  if (!email) return ok;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return fail('El email no tiene un formato válido');
  return ok;
}

/** Valida que una fecha YYYY-MM-DD sea sintácticamente correcta. */
export function validateDateFormat(dateStr: string): ValidationResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return fail('Formato de fecha inválido');
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return fail('Fecha inválida');
  return ok;
}

/** Valida que una hora HH:MM sea sintácticamente correcta. */
export function validateTimeFormat(time: string): ValidationResult {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return fail('Formato de hora inválido');
  return ok;
}

/** Valida que un precio sea un número positivo (o cero). */
export function validatePrice(price: number): ValidationResult {
  if (Number.isNaN(price) || price < 0) return fail('El precio no puede ser negativo');
  return ok;
}

/** Valida que una duración en minutos sea positiva. */
export function validateDuration(duration: number): ValidationResult {
  if (Number.isNaN(duration) || duration <= 0) return fail('La duración debe ser mayor que 0');
  return ok;
}

/**
 * Valida los campos mínimos para crear/editar una cita.
 * Devuelve el primer error encontrado, o null si todo es válido.
 */
export function validateAppointmentForm(input: {
  clientId: string;
  serviceId: string;
  date: string;
  time: string;
}): string | null {
  if (!input.clientId) return 'Selecciona un cliente';
  if (!input.serviceId) return 'Selecciona un servicio';
  if (!validateDateFormat(input.date).valid) return 'Indica la fecha';
  if (!validateTimeFormat(input.time).valid) return 'Indica la hora';
  return null;
}

/**
 * Valida los campos mínimos para crear/editar un cliente.
 * Devuelve el primer error encontrado, o null si todo es válido.
 */
export function validateClientForm(input: { name: string; phone: string; email: string }): string | null {
  const nameCheck = validateRequiredText(input.name, 'El nombre');
  if (!nameCheck.valid) return nameCheck.error;
  const phoneCheck = validatePhone(input.phone);
  if (!phoneCheck.valid) return phoneCheck.error;
  const emailCheck = validateEmail(input.email);
  if (!emailCheck.valid) return emailCheck.error;
  return null;
}
