## Approach
- Read existing files before writing. Don't re-read unless changed.
- Thorough in reasoning, concise in output.
- Skip files over 100KB unless required.
- No sycophantic openers or closing fluff.
- No emojis or em-dashes.
- Do not guess APIs, versions, flags, commit SHAs, or package names. Verify by reading code or docs before asserting.

## Documentación (docs/)
Índice de los documentos del proyecto. Para el estado actual y los próximos pasos, leer primero `docs/ESTADO_MULTINEGOCIO.md` (el estado vive ahí, no en este índice).
- `docs/ESTADO_MULTINEGOCIO.md`: punto de entrada. Estado del multi-negocio/login y qué falta. Empezar aquí.
- `docs/CUTOVER_PROD.md`: guion paso a paso para pasar el login a producción sin perder datos.
- `docs/migrations/001_multitenant.sql`: migración SQL en sitio (mono a multi-negocio) para una BBDD con datos.
- `docs/migrations/004_hardening.sql`: endurecimiento (CHECKs de integridad, unique por usuario, FK compuesta; bloque opcional de RLS por suscripción para el lanzamiento del cobro).
- `docs/migrations/006_employees.sql`: equipo (tabla `employees` + `employee_id` en citas y bloqueos; profesionales sin login propio).
- `docs/migrations/007_realtime.sql`: tiempo real entre dispositivos (publicación Realtime + REPLICA IDENTITY FULL en las tablas de datos).
- `docs/schema.sql`: esquema multi-negocio (login) para crear una BBDD desde cero.
- `docs/MULTI_TENANT_PLAN.md`: plan original por fases del multi-negocio.
- `docs/NEGOCIO_COSTES_PRECIOS.md`: negocio (costes, infraestructura, precios y monetización).
- `docs/MONETIZACION_STRIPE.md`: puesta en marcha del cobro (suscripción + trial + Stripe). Código hecho; pasos manuales (Stripe, secrets, deploy) pendientes.