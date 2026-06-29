import { fmtDate } from './dateUtils';
import { DEFAULT_MESSAGE_TEMPLATES } from '@/types';

/** Construye un enlace wa.me con el mensaje prerellenado (quita todo lo que no sea dígito del teléfono). */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Sustituye las variables {clave} de una plantilla por sus valores. Una clave
 * sin valor se deja tal cual (p. ej. {desconocida}) en vez de romper el texto.
 */
export function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
}

/**
 * Mensaje de recordatorio de cita. Si se pasa una plantilla personalizada
 * (desde la config) se usa esa; si está vacía, cae a la de por defecto.
 */
export function buildReminderMessage(
  opts: { clientName: string; serviceName: string; date: string; time: string },
  template?: string,
): string {
  const t = template?.trim() || DEFAULT_MESSAGE_TEMPLATES.reminder;
  return renderTemplate(t, {
    cliente: opts.clientName,
    servicio: opts.serviceName,
    fecha: fmtDate(opts.date),
    hora: opts.time,
  });
}

/** Mensaje de "win-back" para clientas que llevan tiempo sin venir. */
export function buildWinBackMessage(opts: { clientName: string }, template?: string): string {
  const t = template?.trim() || DEFAULT_MESSAGE_TEMPLATES.winback;
  return renderTemplate(t, { cliente: opts.clientName });
}

/** Mensaje de felicitación de cumpleaños. */
export function buildBirthdayMessage(opts: { clientName: string }, template?: string): string {
  const t = template?.trim() || DEFAULT_MESSAGE_TEMPLATES.birthday;
  return renderTemplate(t, { cliente: opts.clientName });
}

/** Mensaje para difundir los huecos libres del día (WhatsApp, estado, historia de Insta...). */
export function buildFreeSlotsMessage(opts: { slots: string[] }, template?: string): string {
  const t = template?.trim() || DEFAULT_MESSAGE_TEMPLATES.freeSlots;
  const huecos = opts.slots.map((s) => `• ${s}`).join('\n');
  return renderTemplate(t, { huecos });
}
