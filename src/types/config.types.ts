/**
 * Tipos relacionados con la configuración del negocio.
 */

export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface WorkingHoursDay {
  open: boolean;
  start: string; // HH:MM
  end: string; // HH:MM
}

export type WorkingHours = Record<DayKey, WorkingHoursDay>;

export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Plantillas de los mensajes de WhatsApp, editables desde Ajustes. Cada texto
 * admite variables entre llaves que se sustituyen al enviar (ver renderTemplate
 * en utils/whatsapp): {cliente}, {servicio}, {fecha}, {hora} y, en huecos
 * libres, {huecos}.
 */
export interface MessageTemplates {
  reminder: string;
  birthday: string;
  winback: string;
  freeSlots: string;
}

export const DEFAULT_MESSAGE_TEMPLATES: MessageTemplates = {
  reminder: 'Hola {cliente}! 👋 Te recuerdo tu cita de *{servicio}* el *{fecha}* a las *{hora}*. ¡Hasta pronto! 💇‍♀️',
  birthday: 'Hola {cliente}! 🎂🎉 ¡Feliz cumpleaños! Te deseamos un día estupendo. Un abrazo 💕',
  winback: 'Hola {cliente}! 💕 Hace un tiempo que no te vemos por aquí y te echamos de menos. ¿Te animas a reservar tu próxima cita? Tengo huecos disponibles 😊',
  freeSlots: '¡Hola! 💅 Hoy todavía tengo estos huecos libres:\n{huecos}\n\n¿Quieres que te reserve uno? ¡Escríbeme! 😊',
};

/** Preferencias de notificaciones locales (avisos en el móvil de la dueña). */
export interface NotificationPrefs {
  /** Interruptor maestro: si está apagado, no se programa ninguna. */
  enabled: boolean;
  /** Resumen a las 20:00 de las citas de mañana. */
  eveningSummary: boolean;
  /** Aviso 1h antes de cada cita. */
  perAppointment: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: false,
  eveningSummary: true,
  perAppointment: false,
};

export interface BusinessConfig {
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  /** Si la trabajadora usa los recordatorios por WhatsApp (enlace wa.me). */
  reminderEnabled: boolean;
  currency: string;
  workingHours: WorkingHours;
  theme: ThemeMode;
  /** Plantillas editables de los mensajes de WhatsApp. */
  messageTemplates: MessageTemplates;
  /** Preferencias de notificaciones locales. */
  notifications: NotificationPrefs;
  /** Reserva online pública: interruptor y slug del enlace (/reserva/<slug>).
   * El slug se autogenera al activar (nombre del negocio + sufijo aleatorio)
   * y es único entre negocios (índice de la migración 008). */
  bookingEnabled: boolean;
  bookingSlug: string;
}

export const DEFAULT_CONFIG: BusinessConfig = {
  businessName: 'Mi Negocio',
  ownerName: 'Admin',
  phone: '',
  email: '',
  reminderEnabled: true,
  currency: '€',
  workingHours: {
    Mon: { open: true, start: '09:00', end: '19:00' },
    Tue: { open: true, start: '09:00', end: '19:00' },
    Wed: { open: true, start: '09:00', end: '19:00' },
    Thu: { open: true, start: '09:00', end: '19:00' },
    Fri: { open: true, start: '09:00', end: '20:00' },
    Sat: { open: true, start: '09:00', end: '15:00' },
    Sun: { open: false, start: '10:00', end: '14:00' },
  },
  theme: 'light',
  messageTemplates: DEFAULT_MESSAGE_TEMPLATES,
  notifications: DEFAULT_NOTIFICATION_PREFS,
  bookingEnabled: false,
  bookingSlug: '',
};

/** Fila tal cual se almacena en Supabase: fila única id=1 con todo en jsonb. */
export interface ConfigRow {
  id: number;
  data: BusinessConfig;
}
