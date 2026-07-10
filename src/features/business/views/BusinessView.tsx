import { IconPlus, IconBriefcase, IconUsers } from '@tabler/icons-react';
import { useServiceManagement } from '@/features/settings/hooks/useServiceManagement';
import { useEmployeeManagement } from '@/features/settings/hooks/useEmployeeManagement';
import {
  SettingsSection,
  ServiceListItem,
  ServiceFormDrawer,
  EmployeeListItem,
  EmployeeFormDrawer,
  BookingSection,
} from '@/features/settings/components';
import { EmptyState } from '@/components/ui';
import { PageHeader } from '@/components/layout';
import { useIsDesktop } from '@/hooks';

/**
 * Vista "Negocio": lo que ofrece el negocio (servicios, equipo) y el enlace de
 * reserva online, agrupado y accesible en un toque. Antes vivía enterrado en
 * Ajustes; se sacó aquí porque son entidades que se tocan a menudo (precios,
 * altas), a diferencia de la configuración real. Reutiliza los mismos hooks,
 * list items y drawers que usaba Ajustes: cero lógica nueva.
 */
export default function BusinessView() {
  const serviceMgmt = useServiceManagement();
  const employeeMgmt = useEmployeeManagement();
  const isDesktop = useIsDesktop();

  const addButton = (onClick: () => void) => (
    <button onClick={onClick} className="flex items-center gap-1 text-[12px] font-bold text-rose">
      <IconPlus size={14} /> Añadir
    </button>
  );

  return (
    <div className="flex flex-col gap-6 pb-6 pt-4">
      {isDesktop && <PageHeader title="Negocio" subtitle="Servicios, equipo y reserva online" />}

      <SettingsSection title="Servicios" action={addButton(serviceMgmt.openCreateForm)}>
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

      <SettingsSection title="Equipo" action={addButton(employeeMgmt.openCreateForm)}>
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
