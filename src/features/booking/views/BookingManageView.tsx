import { useEffect, useMemo, useState } from 'react';
import { IconCircleCheck, IconCalendarOff, IconCalendarX, IconCalendarEvent } from '@tabler/icons-react';
import { AppLogo, Button, confirmAction } from '@/components/ui';
import {
  fetchManagedAppointment,
  cancelManagedAppointment,
  fetchManagedRescheduleSlots,
  rescheduleManagedAppointment,
  type ManagedAppointment,
  type BookingDay,
} from '@/services/bookingPublicService';
import { dayLetter, dayNum, weekdayName, monthYearLabel } from '@/utils/dateUtils';

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pendiente de confirmar', className: 'bg-amber-dim text-amber' },
  confirmed: { label: 'Confirmada', className: 'bg-green-dim text-green' },
  completed: { label: 'Realizada', className: 'bg-bg-4 text-text-2' },
  cancelled: { label: 'Cancelada', className: 'bg-red-dim text-red' },
  noshow: { label: 'No asististe', className: 'bg-red-dim text-red' },
  reschedule: { label: 'Por reagendar', className: 'bg-amber-dim text-amber' },
};

/**
 * Página PÚBLICA de gestión de una cita (/cita/<token>): sin login, el cliente
 * ve el estado de su cita y, si el negocio lo permite, la cancela o la cambia a
 * otro hueco. El token va en la URL (secreto, único por cita).
 */
export default function BookingManageView() {
  const token = window.location.pathname.split('/')[2] ?? '';

  const [appt, setAppt] = useState<ManagedAppointment | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<'cancelled' | 'rescheduled' | null>(null);

  // Reagenda
  const [rescheduling, setRescheduling] = useState(false);
  const [days, setDays] = useState<BookingDay[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchManagedAppointment(token)
      .then(setAppt)
      .catch((e: Error) => setLoadError(e.message));
  }, [token]);

  const selectedDay = useMemo(() => days?.find((d) => d.date === date), [days, date]);

  function startReschedule() {
    setRescheduling(true);
    setSlotsLoading(true);
    setActionError('');
    fetchManagedRescheduleSlots(token)
      .then((r) => {
        setDays(r.days);
        const firstWithSlots = r.days.find((d) => d.slots.length > 0);
        if (firstWithSlots) setDate(firstWithSlots.date);
      })
      .catch((e: Error) => setActionError(e.message))
      .finally(() => setSlotsLoading(false));
  }

  function handleCancel() {
    confirmAction({
      title: '¿Cancelar tu cita?',
      message: 'Se avisará al negocio. Podrás volver a reservar cuando quieras.',
      confirmLabel: 'Sí, cancelar',
      confirmStyle: 'danger',
      onConfirm: () => {
        setBusy(true);
        cancelManagedAppointment(token)
          .then(() => setOutcome('cancelled'))
          .catch((e: Error) => setActionError(e.message))
          .finally(() => setBusy(false));
      },
    });
  }

  async function confirmReschedule() {
    if (busy || !date || !time) return;
    setBusy(true);
    setActionError('');
    try {
      await rescheduleManagedAppointment(token, date, time);
      setOutcome('rescheduled');
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const chipClass = (selected: boolean) =>
    [
      'shrink-0 rounded-glam border-[1.5px] px-3 py-2 text-[13px] font-bold transition-colors',
      selected ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-2 text-text-2 hover:border-rose/50',
    ].join(' ');

  // --- Pantallas terminales ---
  if (loadError) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconCalendarOff size={40} className="text-text-3" />
          <p className="text-[15px] font-bold text-text">{loadError}</p>
          <p className="text-[13px] text-text-3">Puede que el enlace haya caducado o sea incorrecto.</p>
        </div>
      </Shell>
    );
  }

  if (outcome) {
    return (
      <Shell businessName={appt?.businessName}>
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconCircleCheck size={48} className="text-green" />
          <h2 className="font-display text-[22px] font-bold text-text">
            {outcome === 'cancelled' ? 'Cita cancelada' : '¡Cita cambiada!'}
          </h2>
          <p className="max-w-[300px] text-[14px] leading-relaxed text-text-2">
            {outcome === 'cancelled'
              ? 'Tu cita se ha cancelado. ¡Te esperamos pronto!'
              : `Tu nueva cita es el ${weekdayName(date)} ${dayNum(date)} a las ${time}.`}
          </p>
        </div>
      </Shell>
    );
  }

  if (!appt) {
    return (
      <Shell>
        <div className="py-16 text-center text-[14px] text-text-3">Cargando…</div>
      </Shell>
    );
  }

  const status = STATUS_LABEL[appt.status] ?? { label: appt.status, className: 'bg-bg-4 text-text-2' };
  const nothingAllowed = !appt.canCancel && !appt.canReschedule;

  return (
    <Shell businessName={appt.businessName}>
      <div className="rounded-glam-lg border border-border bg-bg-2 p-4 shadow-glam">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold uppercase tracking-wide text-text-3">Tu cita</span>
          <span className={['rounded-full px-2.5 py-0.5 text-[11px] font-bold', status.className].join(' ')}>
            {status.label}
          </span>
        </div>
        <div className="text-[16px] font-bold text-text">{appt.serviceName}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[14px] text-text-2">
          <IconCalendarEvent size={15} className="text-rose" />
          {weekdayName(appt.date)} {dayNum(appt.date)} de {monthYearLabel(appt.date).split(' ')[0]} · {appt.time}
        </div>
      </div>

      {!rescheduling && (
        <div className="mt-4 flex flex-col gap-2.5">
          {appt.canReschedule && (
            <Button variant="ghost" block onClick={startReschedule}>
              <IconCalendarEvent size={16} /> Cambiar fecha u hora
            </Button>
          )}
          {appt.canCancel && (
            <Button variant="danger" block onClick={handleCancel} disabled={busy}>
              <IconCalendarX size={16} /> Cancelar cita
            </Button>
          )}
          {nothingAllowed && (
            <p className="mt-2 text-center text-[13px] text-text-3">
              Para cambiar o cancelar esta cita, escribe directamente a {appt.businessName}.
            </p>
          )}
          {actionError && <p className="text-center text-[12px] text-red">{actionError}</p>}
        </div>
      )}

      {rescheduling && (
        <div className="mt-5">
          <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-wide text-text-3">Elige un hueco nuevo</h3>
          {slotsLoading && <div className="py-4 text-center text-[13px] text-text-3">Buscando huecos…</div>}
          {days && (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {days.map((d) => (
                  <button
                    key={d.date}
                    onClick={() => d.slots.length > 0 && (setDate(d.date), setTime(''))}
                    disabled={d.slots.length === 0}
                    className={[
                      'flex w-12 shrink-0 flex-col items-center rounded-glam border-[1.5px] py-2 transition-colors',
                      d.date === date
                        ? 'border-rose bg-rose-dim text-rose'
                        : d.slots.length > 0
                          ? 'border-border-2 bg-bg-2 text-text-2'
                          : 'border-border bg-bg-3 text-text-3 opacity-50',
                    ].join(' ')}
                  >
                    <span className="text-[10px] font-bold uppercase">{dayLetter(d.date)}</span>
                    <span className="text-[15px] font-bold">{dayNum(d.date)}</span>
                  </button>
                ))}
              </div>
              {selectedDay && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {selectedDay.slots.map((t) => (
                    <button key={t} onClick={() => setTime(t)} className={chipClass(time === t)}>
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {days.every((d) => d.slots.length === 0) && (
                <p className="py-3 text-center text-[13px] text-text-3">
                  No quedan huecos libres. Escribe al negocio directamente 💌
                </p>
              )}
            </>
          )}
          {actionError && <p className="mt-2 text-center text-[12px] text-red">{actionError}</p>}
          <div className="mt-4 flex gap-2.5">
            <Button variant="ghost" block onClick={() => setRescheduling(false)}>
              Volver
            </Button>
            <Button variant="primary" block onClick={confirmReschedule} disabled={busy || !date || !time}>
              {busy ? 'Cambiando…' : 'Confirmar cambio'}
            </Button>
          </div>
        </div>
      )}
    </Shell>
  );
}

/** Marco común de la página pública. */
function Shell({ businessName, children }: { businessName?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-full overflow-y-auto bg-bg">
      <div className="mx-auto w-full max-w-[480px] px-5 pb-16 pt-10">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <AppLogo size={48} />
          {businessName && <h1 className="font-display text-[24px] font-bold leading-tight text-text">{businessName}</h1>}
          <p className="text-[12px] text-text-3">Gestiona tu cita</p>
        </div>
        {children}
      </div>
    </div>
  );
}
