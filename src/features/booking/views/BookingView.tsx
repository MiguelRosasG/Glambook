import { useEffect, useMemo, useState } from 'react';
import { IconCircleCheck, IconClock, IconCalendarOff, IconLink } from '@tabler/icons-react';
import { AppLogo, Button, Input } from '@/components/ui';
import {
  fetchBookingInfo,
  fetchBookingSlots,
  createBooking,
  type BookingInfo,
  type BookingDay,
} from '@/services/bookingPublicService';
import { dayLetter, dayNum, minutesToHM, weekdayName, monthYearLabel } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/formatters';
import { employeeShortName } from '@/utils/employees';

/**
 * Página PÚBLICA de reserva (/reserva/<slug>): la clienta elige servicio,
 * (profesional), día y hueco, deja nombre y teléfono, y la solicitud entra
 * como "Pendiente" en la agenda del negocio. Sin login ni cuenta.
 *
 * Pensada para el móvil de la clienta (llega desde Instagram/WhatsApp):
 * una columna, pasos cortos, sin jerga.
 */
export default function BookingView() {
  const slug = window.location.pathname.split('/')[2] ?? '';

  const [info, setInfo] = useState<BookingInfo | null>(null);
  const [loadError, setLoadError] = useState('');

  const [serviceId, setServiceId] = useState('');
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [days, setDays] = useState<BookingDay[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [manageToken, setManageToken] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchBookingInfo(slug)
      .then(setInfo)
      .catch((e: Error) => setLoadError(e.message));
  }, [slug]);

  // Al tener servicio (y profesional si aplica), cargar los huecos.
  useEffect(() => {
    if (!serviceId) return;
    setSlotsLoading(true);
    setDays(null);
    setDate('');
    setTime('');
    fetchBookingSlots(slug, serviceId, employeeId)
      .then((r) => {
        setDays(r.days);
        const firstWithSlots = r.days.find((d) => d.slots.length > 0);
        if (firstWithSlots) setDate(firstWithSlots.date);
      })
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setSlotsLoading(false));
  }, [slug, serviceId, employeeId]);

  const service = info?.services.find((s) => s.id === serviceId);
  const selectedDay = useMemo(() => days?.find((d) => d.date === date), [days, date]);

  async function handleSubmit() {
    if (submitting) return;
    setSubmitError('');
    if (name.trim().length < 2) return setSubmitError('Escribe tu nombre');
    if (phone.trim().replace(/\D/g, '').length < 6) return setSubmitError('Escribe un teléfono válido');
    setSubmitting(true);
    try {
      const res = await createBooking({
        slug,
        serviceId,
        employeeId,
        date,
        time,
        clientName: name,
        clientPhone: phone,
        note: info?.showNotes ? note : undefined,
      });
      setManageToken(res.manageToken);
      setDone(true);
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setSubmitting(false);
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
          <p className="text-[13px] text-text-3">Pídele al negocio su enlace actualizado.</p>
        </div>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell businessName={info?.businessName}>
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconCircleCheck size={48} className="text-green" />
          <h2 className="font-display text-[22px] font-bold text-text">¡Solicitud enviada!</h2>
          <p className="max-w-[300px] text-[14px] leading-relaxed text-text-2">
            {info?.businessName} revisará tu petición y te confirmará la cita
            {phone ? ' por teléfono o WhatsApp' : ''}. ¡Gracias!
          </p>
          <div className="mt-2 rounded-glam-lg border border-border bg-bg-2 px-5 py-3 text-[14px] text-text">
            <div className="font-bold">{service?.name}</div>
            <div className="mt-0.5 text-text-2">
              {weekdayName(date)} {dayNum(date)} de {monthYearLabel(date).split(' ')[0]} · {time}
            </div>
          </div>
          {manageToken && (
            <div className="mt-2 w-full max-w-[340px]">
              <p className="mb-1.5 text-[12px] text-text-3">Guarda este enlace para cancelar o cambiar tu cita:</p>
              <button
                onClick={() => {
                  navigator.clipboard
                    .writeText(`${window.location.origin}/cita/${manageToken}`)
                    .then(() => setCopied(true))
                    .catch(() => {});
                }}
                className="flex w-full items-center gap-2 rounded-glam border border-border bg-bg-3 px-3 py-2.5 text-left"
              >
                <IconLink size={16} className="shrink-0 text-text-3" />
                <span className="min-w-0 flex-1 truncate text-[12px] text-text-2">
                  {window.location.origin}/cita/{manageToken}
                </span>
                <span className="shrink-0 text-[12px] font-bold text-rose">{copied ? '¡Copiado!' : 'Copiar'}</span>
              </button>
            </div>
          )}
        </div>
      </Shell>
    );
  }

  if (!info) {
    return (
      <Shell>
        <div className="py-16 text-center text-[14px] text-text-3">Cargando…</div>
      </Shell>
    );
  }

  return (
    <Shell businessName={info.businessName}>
      {/* 1 · Servicio */}
      <StepTitle n={1} label="¿Qué te quieres hacer?" />
      <div className="flex flex-col gap-2">
        {info.services.map((s) => (
          <button
            key={s.id}
            onClick={() => setServiceId(s.id)}
            className={[
              'flex items-center justify-between gap-3 rounded-glam-lg border-[1.5px] px-4 py-3 text-left transition-colors',
              serviceId === s.id ? 'border-rose bg-rose-dim' : 'border-border bg-bg-2 hover:border-rose/50',
            ].join(' ')}
          >
            <div>
              <div className="text-[14px] font-bold text-text">{s.name}</div>
              <div className="mt-0.5 flex items-center gap-1 text-[12px] text-text-3">
                <IconClock size={13} /> {minutesToHM(s.duration)}
              </div>
            </div>
            <div className="shrink-0 text-[15px] font-bold text-text">{formatCurrency(s.price, info.currency)}</div>
          </button>
        ))}
      </div>

      {/* 2 · Profesional (solo si hay equipo) */}
      {serviceId && info.employees.length > 0 && (
        <>
          <StepTitle n={2} label="¿Con quién?" />
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setEmployeeId(null)} className={chipClass(employeeId === null)}>
              Cualquiera
            </button>
            {info.employees.map((e) => (
              <button key={e.id} onClick={() => setEmployeeId(e.id)} className={chipClass(employeeId === e.id)}>
                {employeeShortName(e.name)}
              </button>
            ))}
          </div>
        </>
      )}

      {/* 3 · Día y hora */}
      {serviceId && (
        <>
          <StepTitle n={info.employees.length > 0 ? 3 : 2} label="¿Cuándo?" />
          {slotsLoading && <div className="py-4 text-center text-[13px] text-text-3">Buscando huecos…</div>}
          {days && (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {days.map((d) => (
                  <button
                    key={d.date}
                    onClick={() => d.slots.length > 0 && setDate(d.date)}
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
                  No quedan huecos en los próximos días. Escríbele al negocio directamente 💌
                </p>
              )}
            </>
          )}
        </>
      )}

      {/* 4 · Tus datos */}
      {serviceId && date && time && (
        <>
          <StepTitle n={info.employees.length > 0 ? 4 : 3} label="Tus datos" />
          <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" />
          <Input
            label="Teléfono"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="612 345 678"
          />
          {info.showNotes && (
            <label className="mb-3 block">
              <span className="mb-1 block text-[13px] font-semibold text-text-2">Notas (opcional)</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={140}
                placeholder="Algo que el negocio deba saber"
                className="w-full resize-none rounded-glam border-[1.5px] border-border-2 bg-bg-2 px-3 py-2 text-[14px] text-text placeholder:text-text-3 focus:border-rose focus:outline-none"
              />
            </label>
          )}
          {submitError && <p className="mb-2 text-[12px] text-red">{submitError}</p>}
          <Button variant="primary" block onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Enviando…' : `Pedir cita · ${weekdayName(date)} ${dayNum(date)}, ${time}`}
          </Button>
          <p className="mt-2 text-center text-[11px] leading-relaxed text-text-3">
            Tu petición queda pendiente hasta que {info.businessName} la confirme.
          </p>
        </>
      )}
    </Shell>
  );
}

function StepTitle({ n, label }: { n: number; label: string }) {
  return (
    <h3 className="mb-2.5 mt-6 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-text-3">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-dim text-[11px] text-rose">
        {n}
      </span>
      {label}
    </h3>
  );
}

/** Marco común de la página pública: fondo de marca, logo y nombre del negocio. */
function Shell({ businessName, children }: { businessName?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-full overflow-y-auto bg-bg">
      <div className="mx-auto w-full max-w-[480px] px-5 pb-16 pt-10">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <AppLogo size={48} />
          {businessName && <h1 className="font-display text-[24px] font-bold leading-tight text-text">{businessName}</h1>}
          <p className="text-[12px] text-text-3">Reserva tu cita online</p>
        </div>
        {children}
      </div>
    </div>
  );
}
