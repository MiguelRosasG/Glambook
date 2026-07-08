import { useState, useRef } from 'react';
import {
  IconPlus,
  IconBuildingStore,
  IconClock,
  IconPalette,
  IconBrandWhatsapp,
  IconDownload,
  IconBriefcase,
  IconDeviceFloppy,
  IconUpload,
  IconMessage2,
  IconBell,
  IconBug,
  IconLogout,
  IconCreditCard,
  IconTrash,
  IconShieldLock,
  IconFileText,
  IconUsers,
} from '@tabler/icons-react';
import { Capacitor } from '@capacitor/core';
import { requestNotificationPermission } from '@/services/notificationsService';
import { startCheckout, openBillingPortal } from '@/services/billingService';
import { useBillingStore, selectTrialDaysLeft } from '@/store/useBillingStore';
import { featureFlags } from '@/config/featureFlags';
import { LEGAL_URLS, legalLinksReady } from '@/config/legal';
import { openExternalUrl } from '@/utils/openUrl';
import { useServiceManagement } from '../hooks/useServiceManagement';
import { useEmployeeManagement } from '../hooks/useEmployeeManagement';
import {
  SettingsSection,
  SettingsGroup,
  SettingsRow,
  BusinessInfoDrawer,
  WorkingHoursDrawer,
  ServiceListItem,
  ServiceFormDrawer,
  EmployeeListItem,
  EmployeeFormDrawer,
  ThemeSelector,
  MessageTemplatesDrawer,
  BookingSection,
} from '../components';
import { exportClientsToCsv } from '../services/clientsExport';
import { exportBackup, readBackupFile, getLastBackupAt } from '../services/backupService';
import { replaceFullDB } from '@/services/syncService';
import { EmptyState, confirmAction } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { useUIStore } from '@/store/useUIStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useServicesStore } from '@/store/useServicesStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useBlocksStore } from '@/store/useBlocksStore';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from '@/store/useToastStore';
import type { DayKey, WorkingHours, ThemeMode, NotificationPrefs } from '@/types';

const DAY_ORDER: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_SHORT: Record<DayKey, string> = {
  Mon: 'Lun', Tue: 'Mar', Wed: 'Mié', Thu: 'Jue', Fri: 'Vie', Sat: 'Sáb', Sun: 'Dom',
};
const THEME_LABEL: Record<ThemeMode, string> = { light: 'Claro', dark: 'Oscuro', system: 'Sistema' };

/** Resumen corto del horario para el subtítulo de la fila: "Lun–Sáb · 09:00–19:00". */
function workingHoursSummary(wh: WorkingHours): string {
  const openDays = DAY_ORDER.filter((d) => wh[d].open);
  if (openDays.length === 0) return 'Cerrado toda la semana';

  // Horario más frecuente entre los días abiertos (el representativo).
  const freq: Record<string, number> = {};
  for (const d of openDays) {
    const key = `${wh[d].start}–${wh[d].end}`;
    freq[key] = (freq[key] ?? 0) + 1;
  }
  const topHours = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];

  const span =
    openDays.length === 1
      ? DAY_SHORT[openDays[0]]
      : `${DAY_SHORT[openDays[0]]}–${DAY_SHORT[openDays[openDays.length - 1]]}`;

  return `${span} · ${topHours}`;
}

/** Vista de Ajustes: negocio, apariencia, recordatorios, datos y servicios. */
export default function SettingsView() {
  const serviceMgmt = useServiceManagement();
  const employeeMgmt = useEmployeeManagement();
  const config = useConfigStore((s) => s.config);
  const updateConfig = useConfigStore((s) => s.updateConfig);
  const theme = useUIStore((s) => s.theme);
  const clients = useClientsStore((s) => s.clients);
  const setClients = useClientsStore((s) => s.setClients);
  const setServices = useServicesStore((s) => s.setServices);
  const setEmployees = useEmployeesStore((s) => s.setEmployees);
  const setAppointments = useAppointmentsStore((s) => s.setAppointments);
  const setBlocks = useBlocksStore((s) => s.setBlocks);
  const setConfig = useConfigStore((s) => s.setConfig);
  const userEmail = useAuthStore((s) => s.user?.email ?? null);
  const subscription = useBillingStore((s) => s.subscription);
  const trialDaysLeft = useBillingStore(selectTrialDaysLeft);

  const [billingBusy, setBillingBusy] = useState(false);
  const [businessOpen, setBusinessOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(getLastBackupAt());
  const [crashTest, setCrashTest] = useState(false); // herramienta dev: probar el ErrorBoundary
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reminderOn = config.reminderEnabled;

  async function handleExportClients() {
    if (clients.length === 0) {
      toast('No hay clientas para exportar', 'error');
      return;
    }
    await exportClientsToCsv(clients);
    toast(`${clients.length} cliente${clients.length !== 1 ? 's' : ''} exportada${clients.length !== 1 ? 's' : ''} 📄`, 'success');
  }

  async function handleBackup() {
    const saved = await exportBackup();
    if (!saved) return; // se cerró el menú de compartir sin guardar
    setLastBackupAt(Date.now());
    toast('Copia de seguridad guardada 💾', 'success');
  }

  function backupAgeLabel(ts: number | null): string {
    if (ts === null) return 'Aún no has hecho ninguna copia';
    const days = Math.floor((Date.now() - ts) / 86_400_000);
    if (days <= 0) return 'Última copia: hoy';
    if (days === 1) return 'Última copia: ayer';
    return `Última copia: hace ${days} días`;
  }

  const backupStale = lastBackupAt === null || Date.now() - lastBackupAt > 7 * 86_400_000;

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite re-seleccionar el mismo archivo
    if (!file) return;

    let parsed;
    try {
      parsed = await readBackupFile(file);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo leer la copia', 'error');
      return;
    }

    const { db, counts, discarded } = parsed;
    const discardedNote =
      discarded > 0
        ? `\n\nAviso: ${discarded} registro${discarded !== 1 ? 's' : ''} del archivo estaba${discarded !== 1 ? 'n' : ''} dañado${discarded !== 1 ? 's' : ''} y no se restaurará${discarded !== 1 ? 'n' : ''}.`
        : '';
    confirmAction({
      title: '¿Restaurar esta copia?',
      message: `Se reemplazarán TODOS los datos actuales por:\n${counts.clients} clientas · ${counts.services} servicios · ${counts.appointments} citas.${discardedNote}\n\nEsta acción no se puede deshacer.`,
      confirmLabel: 'Restaurar',
      confirmStyle: 'danger',
      onConfirm: () => {
        // 1. Reemplazar el estado local (UI + localStorage) al instante.
        setClients(db.clients);
        setServices(db.services);
        setEmployees(db.employees);
        setAppointments(db.appointments);
        setBlocks(db.blocks);
        setConfig(db.config);

        // 2. Reemplazar en Supabase: borra lo que ya no está en la copia y sube
        // el resto (clientes/servicios antes que las citas, por la FK). Así
        // restaurar es un reemplazo real, no una fusión. RLS acota el borrado a
        // las filas del propio usuario.
        void (async () => {
          toast('Restaurando copia…', 'info');
          try {
            await replaceFullDB(db);
            toast('Copia restaurada y sincronizada ✨', 'success');
          } catch (e) {
            console.warn('[SettingsView] Error sincronizando la restauración:', e);
            toast('Copia restaurada en local; falló la sincronización con la nube', 'error');
          }
        })();
      },
    });
  }

  function toggleReminder() {
    const next = !reminderOn;
    updateConfig({ reminderEnabled: next });
    toast(next ? 'Recordatorios de WhatsApp activados' : 'Recordatorios desactivados', next ? 'success' : 'info');
  }

  const notif = config.notifications;

  async function toggleNotifications() {
    if (!Capacitor.isNativePlatform()) {
      toast('Las notificaciones solo funcionan en la app del móvil', 'info');
      return;
    }
    const next = !notif.enabled;
    if (next) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        toast('Da permiso de notificaciones en los ajustes del sistema', 'error');
        return;
      }
    }
    updateConfig({ notifications: { ...notif, enabled: next } });
    toast(next ? 'Notificaciones activadas' : 'Notificaciones desactivadas', next ? 'success' : 'info');
  }

  function setNotifPref(patch: Partial<NotificationPrefs>) {
    updateConfig({ notifications: { ...notif, ...patch } });
  }

  // --- Suscripción ---
  // Texto de estado y acción según la suscripción. `portal` = ir a gestionar en
  // Stripe (cambiar tarjeta/cancelar); si no, abrir el Checkout para suscribirse.
  const subStatus = subscription?.status ?? null;
  const periodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('es-ES', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : null;

  const billing =
    subStatus === 'active'
      ? { title: 'Suscripción activa', subtitle: periodEnd ? `Próximo cobro: ${periodEnd}` : 'Plan 9,99 EUR/mes', action: 'portal' as const, cta: 'Gestionar' }
      : subStatus === 'past_due'
        ? { title: 'Pago pendiente', subtitle: 'Actualiza tu método de pago', action: 'portal' as const, cta: 'Resolver' }
        : subStatus === 'canceled'
          ? { title: 'Suscripción cancelada', subtitle: 'Reactívala para seguir usando Glambook', action: 'checkout' as const, cta: 'Reactivar' }
          : { title: 'Prueba gratuita', subtitle: trialDaysLeft > 0 ? `Te quedan ${trialDaysLeft} días · luego 9,99 EUR/mes` : 'Suscríbete para seguir', action: 'checkout' as const, cta: 'Suscribirme' };

  async function handleBilling() {
    if (billingBusy) return;
    setBillingBusy(true);
    try {
      if (billing.action === 'portal') await openBillingPortal();
      else await startCheckout();
    } catch (e) {
      console.warn('[SettingsView] Error abriendo el pago:', e);
      toast('No se pudo abrir el pago. Inténtalo de nuevo.', 'error');
      setBillingBusy(false);
    }
  }

  function handleSignOut() {
    confirmAction({
      title: '¿Cerrar sesión?',
      message: 'Volverás a la pantalla de acceso. Tus datos quedan guardados en tu cuenta.',
      confirmLabel: 'Cerrar sesión',
      confirmStyle: 'danger',
      onConfirm: () => {
        void useAuthStore.getState().signOut();
      },
    });
  }

  function handleDeleteAccount() {
    // Doble confirmación: es la acción más destructiva de toda la app.
    confirmAction({
      title: '¿Eliminar tu cuenta?',
      message:
        'Se borrarán PARA SIEMPRE tu cuenta y todos tus datos: clientas, citas, servicios y configuración. Si tienes una suscripción, se cancela.\n\nEsta acción no se puede deshacer.',
      confirmLabel: 'Continuar',
      confirmStyle: 'danger',
      onConfirm: () => {
        confirmAction({
          title: 'Última confirmación',
          message:
            'Consejo: haz antes una copia de seguridad (Ajustes → Copia de seguridad) por si cambias de idea.\n\n¿Borrar la cuenta definitivamente?',
          confirmLabel: 'Borrar definitivamente',
          confirmStyle: 'danger',
          onConfirm: () => {
            void (async () => {
              toast('Borrando tu cuenta…', 'info');
              const { error } = await useAuthStore.getState().deleteAccount();
              if (error) {
                console.warn('[SettingsView] Error borrando la cuenta:', error);
                toast('No se pudo borrar la cuenta. Inténtalo de nuevo o escríbenos.', 'error');
                return;
              }
              toast('Cuenta eliminada. Gracias por probar Glambook.', 'success');
            })();
          },
        });
      },
    });
  }

  return (
    <div className="flex flex-col gap-6 pb-6 pt-4">
      {/* Al activarse, lanza un error durante el render para probar el ErrorBoundary. */}
      {featureFlags.devTools && crashTest && <CrashNow />}

      <SettingsSection title="Negocio">
        <SettingsGroup>
          <SettingsRow
            icon={<IconBuildingStore size={20} />}
            iconColor="#c9687a"
            title="Datos del negocio"
            subtitle={config.businessName}
            onClick={() => setBusinessOpen(true)}
          />
          <SettingsRow
            icon={<IconClock size={20} />}
            iconColor="#b8975a"
            title="Horarios de trabajo"
            subtitle={workingHoursSummary(config.workingHours)}
            onClick={() => setHoursOpen(true)}
          />
        </SettingsGroup>
      </SettingsSection>

      <SettingsSection title="Apariencia">
        <div className="mb-3 flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-glam bg-rose-dim text-rose">
            <IconPalette size={20} />
          </div>
          <div>
            <div className="text-[14px] font-bold text-text">Tema</div>
            <div className="mt-0.5 text-[12px] text-text-3">{THEME_LABEL[theme]}</div>
          </div>
        </div>
        <ThemeSelector />
      </SettingsSection>

      <SettingsSection title="Recordatorios">
        <SettingsGroup>
          <SettingsRow
            icon={<IconBrandWhatsapp size={20} />}
            iconColor="#25D366"
            title="WhatsApp"
            subtitle="Enlace directo wa.me — sin coste"
            trailing={
              <span
                className={[
                  'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold',
                  reminderOn ? 'bg-green-dim text-green' : 'bg-bg-4 text-text-3',
                ].join(' ')}
              >
                {reminderOn ? 'Activo' : 'Inactivo'}
              </span>
            }
            onClick={toggleReminder}
          />
          <SettingsRow
            icon={<IconMessage2 size={20} />}
            iconColor="#5a7eb8"
            title="Plantillas de mensajes"
            subtitle="Personaliza el texto de tus WhatsApp"
            onClick={() => setMessagesOpen(true)}
          />
        </SettingsGroup>
      </SettingsSection>

      <SettingsSection title="Notificaciones">
        <SettingsGroup>
          <SettingsRow
            icon={<IconBell size={20} />}
            iconColor="#c4853a"
            title="Avisos en el móvil"
            subtitle="Recordatorios para ti, aunque la app esté cerrada"
            trailing={<OnOffBadge active={notif.enabled} />}
            onClick={toggleNotifications}
          />
          {notif.enabled && (
            <>
              <SettingsRow
                icon={<IconBell size={20} />}
                iconColor="#5a9478"
                title="Resumen de la tarde"
                subtitle="A las 20:00, las citas de mañana"
                trailing={<OnOffBadge active={notif.eveningSummary} />}
                onClick={() => setNotifPref({ eveningSummary: !notif.eveningSummary })}
              />
              <SettingsRow
                icon={<IconBell size={20} />}
                iconColor="#5a7eb8"
                title="1 hora antes de cada cita"
                subtitle="Aviso por cada cita próxima"
                trailing={<OnOffBadge active={notif.perAppointment} />}
                onClick={() => setNotifPref({ perAppointment: !notif.perAppointment })}
              />
            </>
          )}
        </SettingsGroup>
      </SettingsSection>

      <SettingsSection title="Datos">
        <SettingsGroup>
          <SettingsRow
            icon={<IconDeviceFloppy size={20} />}
            iconColor="#5aa06e"
            title="Copia de seguridad"
            subtitle={backupAgeLabel(lastBackupAt)}
            trailing={
              backupStale ? (
                <span className="shrink-0 rounded-full bg-amber-dim px-2.5 py-1 text-[11px] font-bold text-amber">
                  Pendiente
                </span>
              ) : undefined
            }
            onClick={handleBackup}
          />
          <SettingsRow
            icon={<IconUpload size={20} />}
            iconColor="#b8975a"
            title="Restaurar copia"
            subtitle="Reemplaza tus datos con los de un archivo"
            onClick={() => fileInputRef.current?.click()}
          />
          <SettingsRow
            icon={<IconDownload size={20} />}
            iconColor="#5a7eb8"
            title="Exportar clientes"
            subtitle="Descarga un CSV con todas tus clientas"
            onClick={handleExportClients}
          />
          {/* Herramienta de desarrollo: visible solo si featureFlags.devTools (VITE_DEV_TOOLS). */}
          {featureFlags.devTools && (
            <SettingsRow
              icon={<IconBug size={20} />}
              iconColor="#c9485a"
              title="Probar pantalla de error"
              subtitle="Fuerza un fallo para ver la recuperación"
              onClick={() => setCrashTest(true)}
            />
          )}
        </SettingsGroup>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleRestoreFile}
        />
      </SettingsSection>

      <SettingsSection
        title="Servicios"
        action={
          <button onClick={serviceMgmt.openCreateForm} className="flex items-center gap-1 text-[12px] font-bold text-rose">
            <IconPlus size={14} /> Añadir
          </button>
        }
      >
        {serviceMgmt.services.length === 0 ? (
          <EmptyState icon={<IconBriefcase size={28} />} title="Sin servicios" description="Añade tu primer servicio" />
        ) : (
          <div className="flex flex-col gap-2">
            {serviceMgmt.services.map((service) => (
              <ServiceListItem key={service.id} service={service} onClick={() => serviceMgmt.openEditForm(service)} />
            ))}
          </div>
        )}
      </SettingsSection>

      <SettingsSection
        title="Equipo"
        action={
          <button onClick={employeeMgmt.openCreateForm} className="flex items-center gap-1 text-[12px] font-bold text-rose">
            <IconPlus size={14} /> Añadir
          </button>
        }
      >
        {employeeMgmt.employees.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={28} />}
            title="Trabajas sola"
            description="Si tienes equipo, añade a cada profesional para asignarle citas y ver su agenda"
          />
        ) : (
          <div className="flex flex-col gap-2">
            {employeeMgmt.employees.map((employee) => (
              <EmployeeListItem key={employee.id} employee={employee} onClick={() => employeeMgmt.openEditForm(employee)} />
            ))}
          </div>
        )}
      </SettingsSection>

      <BookingSection />

      {featureFlags.billingEnabled && (
        <SettingsSection title="Suscripción">
          <SettingsGroup>
            <SettingsRow
              icon={<IconCreditCard size={20} />}
              iconColor="#c9687a"
              title={billing.title}
              subtitle={billing.subtitle}
              trailing={
                <span
                  className={[
                    'shrink-0 rounded-full px-3 py-1 text-[12px] font-bold text-white',
                    billingBusy ? 'opacity-60' : '',
                    billing.action === 'portal' && subStatus === 'active' ? 'bg-bg-4 !text-text-2' : 'bg-rose',
                  ].join(' ')}
                >
                  {billingBusy ? '…' : billing.cta}
                </span>
              }
              onClick={handleBilling}
            />
          </SettingsGroup>
        </SettingsSection>
      )}

      {/* Solo se muestra cuando los documentos legales tienen URL publicada
          (LEGAL_URLS). Hasta entonces se oculta para no dejar enlaces rotos. */}
      {legalLinksReady && (
        <SettingsSection title="Legal">
          <SettingsGroup>
            <SettingsRow
              icon={<IconShieldLock size={20} />}
              iconColor="#5a7eb8"
              title="Política de privacidad"
              subtitle="Cómo tratamos tus datos"
              onClick={() => void openExternalUrl(LEGAL_URLS.privacy)}
            />
            <SettingsRow
              icon={<IconFileText size={20} />}
              iconColor="#6b6560"
              title="Términos de servicio"
              subtitle="Condiciones de uso de la app"
              onClick={() => void openExternalUrl(LEGAL_URLS.terms)}
            />
          </SettingsGroup>
        </SettingsSection>
      )}

      {featureFlags.authEnabled && (
        <SettingsSection title="Cuenta">
          <SettingsGroup>
            <SettingsRow
              icon={<IconLogout size={20} />}
              iconColor="#c9485a"
              title="Cerrar sesión"
              subtitle={userEmail ?? 'Sesión activa'}
              onClick={handleSignOut}
            />
            <SettingsRow
              icon={<IconTrash size={20} />}
              iconColor="#c9485a"
              title="Eliminar cuenta"
              subtitle="Borra tu cuenta y todos tus datos para siempre"
              onClick={handleDeleteAccount}
            />
          </SettingsGroup>
        </SettingsSection>
      )}

      <BusinessInfoDrawer open={businessOpen} onClose={() => setBusinessOpen(false)} />
      <WorkingHoursDrawer open={hoursOpen} onClose={() => setHoursOpen(false)} />
      <MessageTemplatesDrawer open={messagesOpen} onClose={() => setMessagesOpen(false)} />
      <ServiceFormDrawer
        open={serviceMgmt.formOpen}
        editingService={serviceMgmt.editingService}
        onClose={serviceMgmt.closeForm}
        onSave={serviceMgmt.save}
        onDelete={serviceMgmt.deleteService}
      />
      <EmployeeFormDrawer
        open={employeeMgmt.formOpen}
        editingEmployee={employeeMgmt.editingEmployee}
        onClose={employeeMgmt.closeForm}
        onSave={employeeMgmt.save}
        onDelete={employeeMgmt.deleteEmployee}
      />
    </div>
  );
}

/** Herramienta dev: lanza un error durante el render para probar el ErrorBoundary. */
function CrashNow(): never {
  throw new Error('Crash de prueba para verificar la pantalla de recuperación');
}

/** Chip Activo/Inactivo para las filas de Ajustes con interruptor. */
function OnOffBadge({ active }: { active: boolean }) {
  return (
    <span
      className={[
        'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold',
        active ? 'bg-green-dim text-green' : 'bg-bg-4 text-text-3',
      ].join(' ')}
    >
      {active ? 'Activo' : 'Inactivo'}
    </span>
  );
}
