import { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconPlus, IconCalendarX, IconCalendarMonth, IconChevronDown } from '@tabler/icons-react';
import { DayStrip } from '../components/DayStrip';
import { Timeline } from '../components/Timeline';
import { EmployeeFilterChips } from '../components/EmployeeFilterChips';
import {
  AppointmentFormDrawer,
  AppointmentDetailDrawer,
  RepeatAppointmentDrawer,
} from '@/features/appointments/components';
import { CalendarGrid } from '@/features/calendar/components';
import { BlockFormDrawer } from '../components/BlockFormDrawer';
import { AddChoiceSheet } from '../components/AddChoiceSheet';
import { useUIStore } from '@/store/useUIStore';
import { useAppointmentsStore } from '@/store/useAppointmentsStore';
import { useClientsStore } from '@/store/useClientsStore';
import { useEmployeesStore } from '@/store/useEmployeesStore';
import { useFabStore } from '@/store/useFabStore';
import { dateLabel, todayStr } from '@/utils/dateUtils';
import { occupiesSameAgenda } from '@/utils/employees';
import { toast } from '@/store/useToastStore';
import { confirmAction, Drawer } from '@/components/ui';
import type { Appointment, TimeBlock } from '@/types';

type DrawerKind = 'form' | 'detail' | 'repeat' | null;

/**
 * Vista principal de Agenda: strip de dias infinito + timeline del dia
 * seleccionado con huecos libres + gestion completa de citas (crear,
 * editar, ver detalle, repetir, cancelar el dia entero).
 */
export default function AgendaView() {
  const selectedDate = useUIStore((s) => s.selectedDate);
  const setSelectedDate = useUIStore((s) => s.setSelectedDate);
  const appointments = useAppointmentsStore((s) => s.appointments);
  const updateAppointment = useAppointmentsStore((s) => s.updateAppointment);
  const [searchParams] = useSearchParams();
  const getClient = useClientsStore((s) => s.getClient);
  const employees = useEmployeesStore((s) => s.employees);
  const rawEmployeeFilter = useUIStore((s) => s.agendaEmployeeFilter);
  const setAgendaEmployeeFilter = useUIStore((s) => s.setAgendaEmployeeFilter);

  // Filtro efectivo: si la profesional filtrada se elimina o se desactiva, se
  // vuelve a "Todas" en vez de dejar la agenda apuntando a un fantasma.
  const employeeFilter =
    rawEmployeeFilter && employees.some((e) => e.id === rawEmployeeFilter && e.active) ? rawEmployeeFilter : null;

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.date === selectedDate && (!employeeFilter || occupiesSameAgenda(a.employeeId, employeeFilter)))
        .sort((a, b) => a.time.localeCompare(b.time)),
    [appointments, selectedDate, employeeFilter],
  );

  const [activeDrawer, setActiveDrawer] = useState<DrawerKind>(null);
  const [activeAppointment, setActiveAppointment] = useState<Appointment | null>(null);
  const [prefilledTime, setPrefilledTime] = useState<string | undefined>(undefined);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);

  // Elección "cita o bloqueo" al tocar un hueco / Añadir, y edición de bloqueos.
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [choiceTime, setChoiceTime] = useState<string | undefined>(undefined);
  const [blockOpen, setBlockOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [blockInitialStart, setBlockInitialStart] = useState<string | undefined>(undefined);

  // Al abrir la Agenda decidimos a qué día saltar (una sola vez, al montar):
  // con ?appt=ID (p.ej. desde el banner de "reagendar" del inicio) saltamos al
  // día de esa cita y abrimos su detalle; si no, volvemos al día de hoy.
  // useLayoutEffect para que ocurra antes de que el DayStrip centre el chip.
  useLayoutEffect(() => {
    const apptId = searchParams.get('appt');
    const target = apptId ? appointments.find((a) => a.id === apptId) : undefined;
    if (target) {
      setSelectedDate(target.date);
      setActiveAppointment(target);
      setActiveDrawer('detail');
    } else {
      setSelectedDate(todayStr());
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El FAB de AppShell incrementa este contador; al detectarlo, abrimos el
  // formulario de nueva cita. El ref evita reaccionar al valor inicial al montar.
  const fabTrigger = useFabStore((s) => s.trigger);
  const lastFabTrigger = useRef(fabTrigger);
  useEffect(() => {
    if (fabTrigger !== lastFabTrigger.current) {
      lastFabTrigger.current = fabTrigger;
      // El FAB abre la misma elección "cita o bloqueo" que tocar un hueco.
      setChoiceTime(undefined);
      setChoiceOpen(true);
    }
  }, [fabTrigger]);

  // Cerrar solo cambia el flag del drawer: NO anulamos la cita ni prefilledTime,
  // para que el drawer siga montado y reproduzca su animación de salida (los
  // datos los fijan los handlers de apertura de abajo).
  function closeDrawer() {
    setActiveDrawer(null);
  }

  function handleSelectAppointment(appointment: Appointment) {
    setActiveAppointment(appointment);
    setActiveDrawer('detail');
  }

  // Tocar un hueco (o Añadir) abre la elección cita/bloqueo, recordando la hora.
  function openChoice(time?: string) {
    setChoiceTime(time);
    setChoiceOpen(true);
  }

  function chooseAppointment() {
    setChoiceOpen(false);
    setPrefilledTime(choiceTime);
    setActiveAppointment(null);
    setActiveDrawer('form');
  }

  function chooseBlock() {
    setChoiceOpen(false);
    setEditingBlock(null);
    setBlockInitialStart(choiceTime);
    setBlockOpen(true);
  }

  function handleSelectBlock(block: TimeBlock) {
    setEditingBlock(block);
    setBlockInitialStart(undefined);
    setBlockOpen(true);
  }

  function handleEdit(appointment: Appointment) {
    setPrefilledTime(undefined);
    setActiveAppointment(appointment);
    setActiveDrawer('form');
  }

  function handleRepeat(appointment: Appointment) {
    setActiveAppointment(appointment);
    setActiveDrawer('repeat');
  }

  function handleCancelDay() {
    // Con filtro de profesional activo solo se cancelan SUS citas del día.
    const activeAppointments = dayAppointments.filter((a) => a.status === 'confirmed' || a.status === 'pending');
    if (activeAppointments.length === 0) return;

    const names = activeAppointments.map((a) => getClient(a.clientId)?.name ?? 'Clienta').join(', ');
    const filteredEmployee = employeeFilter ? employees.find((e) => e.id === employeeFilter) : undefined;

    confirmAction({
      title: filteredEmployee
        ? `¿Cancelar las citas de ${filteredEmployee.name} de ${dateLabel(selectedDate)}?`
        : `¿Cancelar citas de ${dateLabel(selectedDate)}?`,
      message: `${names}\n\nSe marcarán como "Reagendar" para que no se te olvide darles nuevo día.`,
      confirmLabel: 'Sí, cancelar',
      confirmStyle: 'danger',
      onConfirm: () => {
        activeAppointments.forEach((a) => {
          updateAppointment({ id: a.id, status: 'reschedule', statusChangeReason: 'Día cancelado' });
        });
        toast(`${activeAppointments.length} cita${activeAppointments.length !== 1 ? 's' : ''} marcadas para reagendar 📅`, 'success');
      },
    });
  }

  const hasActiveAppointments = dayAppointments.some((a) => a.status === 'confirmed' || a.status === 'pending');

  return (
    <div className="flex flex-col gap-3 overflow-x-hidden pb-6 pt-3">
      <DayStrip />

      <EmployeeFilterChips value={employeeFilter} onChange={setAgendaEmployeeFilter} />

      <div className="flex items-start justify-between px-5">
        <button onClick={() => setMonthPickerOpen(true)} className="flex min-w-0 flex-col items-start gap-1 text-left" aria-label="Ir a una fecha">
          <span className="flex min-w-0 max-w-full items-center gap-1.5 rounded-glam bg-bg-3 px-2.5 py-1 font-display text-[16px] font-bold text-text transition-colors active:bg-bg-4">
            <IconCalendarMonth size={15} className="shrink-0 text-rose" />
            <span className="truncate">{dateLabel(selectedDate)}</span>
            <IconChevronDown size={14} className="shrink-0 text-text-3" />
          </span>
          <span className="pl-1 text-[12px] text-text-3">
            {dayAppointments.length} cita{dayAppointments.length !== 1 ? 's' : ''}
          </span>
        </button>
        <div className="flex shrink-0 gap-2">
          {hasActiveAppointments && (
            <button
              onClick={handleCancelDay}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-glam border-[1.5px] border-amber/40 bg-amber-dim px-3 py-1.5 text-[12px] font-bold text-amber"
            >
              <IconCalendarX size={14} className="shrink-0" /> Cancelar día
            </button>
          )}
          <button
            onClick={() => openChoice(undefined)}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-glam bg-rose px-3 py-1.5 text-[12px] font-bold text-white"
          >
            <IconPlus size={14} className="shrink-0" /> Añadir
          </button>
        </div>
      </div>

      <Timeline
        date={selectedDate}
        employeeFilter={employeeFilter}
        onSelectAppointment={handleSelectAppointment}
        onSelectBlock={handleSelectBlock}
        onCreateAtTime={openChoice}
      />

      <AppointmentFormDrawer
        key={`${activeAppointment?.id ?? 'new'}-${prefilledTime ?? ''}-${employeeFilter ?? ''}`}
        open={activeDrawer === 'form'}
        onClose={closeDrawer}
        editingAppointment={activeAppointment}
        initialDate={selectedDate}
        initialTime={prefilledTime}
        initialEmployeeId={employeeFilter}
      />

      <AppointmentDetailDrawer
        open={activeDrawer === 'detail'}
        appointment={activeAppointment}
        onClose={closeDrawer}
        onEdit={handleEdit}
        onRepeat={handleRepeat}
      />

      <RepeatAppointmentDrawer open={activeDrawer === 'repeat'} appointment={activeAppointment} onClose={closeDrawer} />

      <AddChoiceSheet
        open={choiceOpen}
        onClose={() => setChoiceOpen(false)}
        onChooseAppointment={chooseAppointment}
        onChooseBlock={chooseBlock}
      />

      <BlockFormDrawer
        open={blockOpen}
        onClose={() => setBlockOpen(false)}
        date={selectedDate}
        editingBlock={editingBlock}
        initialStart={blockInitialStart}
        initialEmployeeId={employeeFilter}
      />

      <Drawer open={monthPickerOpen} onClose={() => setMonthPickerOpen(false)} title="Ir a una fecha">
        <CalendarGrid
          selectedDate={selectedDate}
          onSelectDate={(date) => {
            setSelectedDate(date);
            setMonthPickerOpen(false);
          }}
        />
      </Drawer>
    </div>
  );
}
