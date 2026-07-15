-- 011_manage_token.sql
-- Enlace de auto-gestión del cliente: token por cita para que quien reserva
-- online pueda cancelar/reagendar desde su enlace sin login (Edge booking-manage).
--
-- La columna es NULLABLE: solo las reservas online reciben token; las citas
-- creadas a mano quedan en null (sin enlace de gestión). Idempotente.

alter table public.appointments add column if not exists manage_token text;

create unique index if not exists idx_appointments_manage_token
  on public.appointments(manage_token)
  where manage_token is not null;
