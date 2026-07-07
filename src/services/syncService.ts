import { fetchClients, pushClient, deleteClientRemote } from './clientsService';
import { fetchServices, pushService, deleteServiceRemote } from './servicesService';
import { fetchEmployees, pushEmployee, deleteEmployeeRemote } from './employeesService';
import { fetchAppointments, pushAppointment, deleteAppointmentRemote } from './appointmentsService';
import { fetchBlocks, pushBlock, deleteBlockRemote } from './blocksService';
import { fetchConfig, pushConfig } from './configService';
import { flushQueue } from './syncQueueService';
import type { LocalDB } from './localStorageService';
import type { Employee, TimeBlock } from '@/types';

/**
 * Orquesta la sincronización completa con Supabase:
 * 1. Vacía primero la cola de operaciones pendientes (lo que se creó offline)
 * 2. Trae el estado fresco de Supabase para las 4 entidades
 *
 * Esto reemplaza lo que en el index.html monolítico era la IIFE de arranque
 * + la función syncFromSupabase().
 */
export async function performFullSync(): Promise<Partial<LocalDB>> {
  // 1. Subir primero lo pendiente, para no pisarlo con lo que traigamos de Supabase
  await flushQueue();

  // 2. Traer datos frescos. Si Supabase no responde (sin red, mal configurado),
  // dejamos que el caller mantenga lo que ya había en localStorage.
  const [clients, services, appointments, config] = await Promise.all([
    fetchClients(),
    fetchServices(),
    fetchAppointments(),
    fetchConfig(),
  ]);

  // Los bloqueos se traen aparte y tolerando error: la tabla `blocks` puede no
  // existir aún (antes de correr el SQL). En ese caso devolvemos blocks=undefined
  // para que el caller NO pise los bloqueos locales con una lista vacía.
  let blocks: TimeBlock[] | undefined;
  try {
    blocks = await fetchBlocks();
  } catch (e) {
    console.warn('[syncService] No se pudieron traer los bloqueos (¿falta la tabla?):', e);
    blocks = undefined;
  }

  // Mismo trato tolerante para el equipo: la tabla `employees` no existe hasta
  // ejecutar la migración 006. undefined = no pisar lo local.
  let employees: Employee[] | undefined;
  try {
    employees = await fetchEmployees();
  } catch (e) {
    console.warn('[syncService] No se pudo traer el equipo (¿falta la tabla?):', e);
    employees = undefined;
  }

  return { clients, services, employees, appointments, blocks, config };
}

/**
 * Sube TODA la base de datos local a Supabase en orden de dependencia.
 * Lo usa la restauración de copias: como `appointments.client_id` tiene una
 * FK contra `clients.id`, los clientes (y servicios) DEBEN existir en Supabase
 * antes de subir las citas, o Supabase rechaza el upsert con
 * "violates foreign key constraint appointments_client_id_fkey".
 *
 * Usa allSettled: si una fila falla, ya queda encolada por su push() y se
 * reintentará en el próximo flushQueue, sin abortar el resto de la subida.
 */
export async function pushFullDB(db: LocalDB): Promise<void> {
  // 1. Padres primero (sin dependencias entre sí).
  await Promise.allSettled(db.clients.map((c) => pushClient(c)));
  await Promise.allSettled(db.services.map((s) => pushService(s)));
  await Promise.allSettled(db.employees.map((e) => pushEmployee(e)));
  // 2. Citas después: ya tienen sus clientes en Supabase.
  await Promise.allSettled(db.appointments.map((a) => pushAppointment(a)));
  // 2b. Bloqueos (sin dependencias). Si la tabla no existe aún, cada push queda
  // encolado y se reintenta cuando exista; no aborta el resto.
  await Promise.allSettled(db.blocks.map((b) => pushBlock(b)));
  // 3. Config (fila única, sin dependencias).
  try {
    await pushConfig(db.config);
  } catch {
    /* queda encolada por pushConfig */
  }
}

/**
 * Reemplaza por completo los datos del usuario en la nube con los de una copia
 * (restaurar copia). A diferencia de pushFullDB (que solo añade/sobrescribe),
 * esto TAMBIÉN borra de la nube lo que ya no está en la copia, para que
 * restaurar sea un reemplazo real y no una fusión.
 *
 * El estado actual se lee de la NUBE (no de local), para que el borrado sea
 * correcto aunque la caché local esté incompleta (p. ej. restaurando en otro
 * dispositivo). RLS garantiza que solo se borran filas del propio usuario.
 *
 * Si no hay red para leer el estado de la nube, cae a pushFullDB (solo sube):
 * mejor una fusión que perder la restauración; el resto se reconcilia al
 * recuperar la conexión.
 */
export async function replaceFullDB(db: LocalDB): Promise<void> {
  let remote: { clients: string[]; services: string[]; employees: string[]; appointments: string[]; blocks: string[] };
  try {
    const [clients, services, appointments] = await Promise.all([
      fetchClients(),
      fetchServices(),
      fetchAppointments(),
    ]);
    // `blocks` y `employees` pueden no existir aún (tablas nuevas): toleramos el fallo.
    let blocks: TimeBlock[] = [];
    try {
      blocks = await fetchBlocks();
    } catch {
      blocks = [];
    }
    let employees: Employee[] = [];
    try {
      employees = await fetchEmployees();
    } catch {
      employees = [];
    }
    remote = {
      clients: clients.map((c) => c.id),
      services: services.map((s) => s.id),
      employees: employees.map((e) => e.id),
      appointments: appointments.map((a) => a.id),
      blocks: blocks.map((b) => b.id),
    };
  } catch (e) {
    console.warn('[syncService] Sin estado de nube para reemplazar; solo se sube la copia:', e);
    await pushFullDB(db);
    return;
  }

  // Ids que se conservan (los presentes en la copia).
  const keepClients = new Set(db.clients.map((c) => c.id));
  const keepServices = new Set(db.services.map((s) => s.id));
  const keepEmployees = new Set(db.employees.map((e) => e.id));
  const keepAppointments = new Set(db.appointments.map((a) => a.id));
  const keepBlocks = new Set(db.blocks.map((b) => b.id));

  // 1. Borrar lo que ya no está en la copia. HIJOS primero (citas antes que
  // clientes, por la FK appointments.client_id -> clients.id).
  await Promise.allSettled(
    remote.appointments.filter((id) => !keepAppointments.has(id)).map((id) => deleteAppointmentRemote(id)),
  );
  await Promise.allSettled(remote.blocks.filter((id) => !keepBlocks.has(id)).map((id) => deleteBlockRemote(id)));
  await Promise.allSettled(remote.clients.filter((id) => !keepClients.has(id)).map((id) => deleteClientRemote(id)));
  await Promise.allSettled(remote.services.filter((id) => !keepServices.has(id)).map((id) => deleteServiceRemote(id)));
  await Promise.allSettled(remote.employees.filter((id) => !keepEmployees.has(id)).map((id) => deleteEmployeeRemote(id)));

  // 2. Subir la copia (PADRES primero). La config se sobrescribe dentro.
  await pushFullDB(db);
}
