import type { BusinessType, MessageTemplates } from '@/types';

/** Sectores elegibles + su etiqueta legible (para el selector de Ajustes). */
export const SECTORS: { value: BusinessType; label: string }[] = [
  { value: 'unas', label: 'Uñas' },
  { value: 'peluqueria', label: 'Peluquería' },
  { value: 'estetica', label: 'Estética / belleza' },
  { value: 'barberia', label: 'Barbería' },
  { value: 'salud', label: 'Salud (fisio, dental, podología…)' },
  { value: 'otro', label: 'Otro' },
];

export function sectorLabel(type: BusinessType): string {
  return SECTORS.find((s) => s.value === type)?.label ?? 'Otro';
}

/**
 * Textos de WhatsApp por defecto adaptados al tono de cada sector. Son solo un
 * punto de partida: la dueña puede editarlos luego. Las variables entre llaves
 * ({cliente}, {servicio}, {fecha}, {hora}, {huecos}) se rellenan al enviar.
 */
export const SECTOR_TEMPLATES: Record<BusinessType, MessageTemplates> = {
  unas: {
    reminder: 'Hola {cliente}! 💅 Te recuerdo tu cita de *{servicio}* el *{fecha}* a las *{hora}*. ¡Nos vemos! ✨',
    birthday: 'Hola {cliente}! 🎂🎉 ¡Feliz cumpleaños! Que tengas un día precioso 💕',
    winback: 'Hola {cliente}! 💕 Hace un tiempo que no te vemos y ya toca renovar esas uñas 💅 ¿Te reservo hueco?',
    freeSlots: '¡Hola! 💅 Hoy me quedan estos huecos libres:\n{huecos}\n\n¿Te reservo uno? ¡Escríbeme! 😊',
  },
  peluqueria: {
    reminder: 'Hola {cliente}! 💇‍♀️ Te recuerdo tu cita de *{servicio}* el *{fecha}* a las *{hora}*. ¡Hasta pronto!',
    birthday: 'Hola {cliente}! 🎂🎉 ¡Feliz cumpleaños! Un abrazo enorme 💕',
    winback: 'Hola {cliente}! 💕 Hace un tiempo que no pasas por la pelu. ¿Te apetece renovar el look? Tengo huecos 😊',
    freeSlots: '¡Hola! 💇‍♀️ Hoy me quedan estos huecos libres:\n{huecos}\n\n¿Quieres uno? ¡Escríbeme! 😊',
  },
  estetica: {
    reminder: 'Hola {cliente}! ✨ Te recuerdo tu cita de *{servicio}* el *{fecha}* a las *{hora}*. ¡Te espero!',
    birthday: 'Hola {cliente}! 🎂 ¡Feliz cumpleaños! Que lo disfrutes muchísimo 💕',
    winback: 'Hola {cliente}! ✨ Hace un tiempo que no te vemos. ¿Reservamos tu próximo tratamiento? 😊',
    freeSlots: '¡Hola! ✨ Hoy tengo estos huecos libres:\n{huecos}\n\n¿Te reservo uno? 😊',
  },
  barberia: {
    reminder: 'Hola {cliente}! ✂️ Te recuerdo tu cita de *{servicio}* el *{fecha}* a las *{hora}*. ¡Nos vemos!',
    birthday: 'Hola {cliente}! 🎉 ¡Feliz cumpleaños! Que pases un gran día.',
    winback: 'Hola {cliente}! Hace un tiempo que no te pasas por la barbería. ¿Toca recorte? Tengo hueco ✂️',
    freeSlots: '¡Hola! ✂️ Hoy me quedan estos huecos libres:\n{huecos}\n\n¿Te reservo uno?',
  },
  salud: {
    reminder: 'Hola {cliente}, le recordamos su cita de {servicio} el {fecha} a las {hora}. Un saludo.',
    birthday: 'Hola {cliente}, ¡feliz cumpleaños! Le deseamos un buen día.',
    winback: 'Hola {cliente}, hace un tiempo de su última visita. Si lo necesita, podemos agendar una nueva cita.',
    freeSlots: 'Hola, hoy tenemos disponibilidad en estos horarios:\n{huecos}\n\nSi le interesa, escríbanos.',
  },
  otro: {
    reminder: 'Hola {cliente}, te recuerdo tu cita de {servicio} el {fecha} a las {hora}. ¡Hasta pronto!',
    birthday: 'Hola {cliente}, ¡feliz cumpleaños! 🎉',
    winback: 'Hola {cliente}, hace un tiempo que no nos vemos. ¿Te reservo tu próxima cita?',
    freeSlots: '¡Hola! Hoy me quedan estos huecos libres:\n{huecos}\n\n¿Quieres uno?',
  },
};
