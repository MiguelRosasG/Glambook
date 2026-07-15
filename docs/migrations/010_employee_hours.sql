-- 010_employee_hours.sql
-- Horario propio por profesional (capa opcional sobre el horario del negocio).
--
-- La columna es NULLABLE a propósito: null = la profesional hereda el horario
-- general del negocio. Solo cuando tiene un horario propio guardado, la reserva
-- online ofrece sus huecos dentro de ESE horario en vez del general.
--
-- Idempotente: se puede correr varias veces sin error.

alter table public.employees add column if not exists working_hours jsonb;
