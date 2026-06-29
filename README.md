# GlamBook — React + Vite + Capacitor

Migración de la PWA original (HTML/CSS/JS monolítico) a una arquitectura
moderna feature-driven con React, TypeScript, Vite y Capacitor, lista para
generar un APK real instalable en Google Play.

## Índice

1. [Stack técnico](#1-stack-técnico)
2. [Estructura del proyecto](#2-estructura-del-proyecto)
3. [Arquitectura](#3-arquitectura)
4. [Configuración de Supabase](#4-configuración-de-supabase)
5. [Desarrollo local](#5-desarrollo-local)
6. [Generar el APK con Android Studio](#6-generar-el-apk-con-android-studio)
7. [Estado de la migración](#7-estado-de-la-migración)
8. [Próximos pasos sugeridos](#8-próximos-pasos-sugeridos)

---


## 1. Stack técnico

| Capa | Tecnología |
|---|---|
| UI | React 19 + TypeScript |
| Estilos | Tailwind CSS v4 (tokens de diseño en `src/index.css`) |
| Build | Vite |
| Estado global | Zustand |
| Routing | React Router (con lazy loading por feature) |
| Backend | Supabase (PostgreSQL + REST) |
| Persistencia local | localStorage (offline-first) |
| Gráficas | Recharts |
| PDF | jsPDF |
| App nativa | Capacitor (Android ya generado; iOS pendiente) |
| Iconos | @tabler/icons-react |

## 2. Estructura del proyecto

```
glambook-react/
├── android/                    # Proyecto nativo Android (generado por Capacitor)
├── public/                     # Iconos PWA
├── src/
│   ├── assets/
│   ├── config/                 # supabaseClient.ts, storageKeys.ts
│   ├── types/                  # Interfaces de cada entidad (Client, Service, Appointment, Config, Sync)
│   ├── utils/                  # dateUtils, formatters, validators (funciones puras, sin estado)
│   ├── services/               # UNICA capa que habla con Supabase - ver sección 3
│   ├── store/                  # Zustand: un store por entidad + sync + UI + toast
│   ├── hooks/                  # useOnlineStatus, useSyncQueue, useNativePlugin, useWorkingHours
│   ├── components/
│   │   ├── ui/                 # Button, Input, Select, Drawer, Avatar, Chip, EmptyState, Toast...
│   │   └── layout/              # Header, BottomNav, AppShell, SyncBadge
│   ├── features/               # Un módulo de negocio = una carpeta
│   │   ├── dashboard/
│   │   ├── agenda/
│   │   ├── appointments/       # Compartido entre dashboard, agenda, clients y search
│   │   ├── clients/
│   │   ├── stats/
│   │   ├── settings/
│   │   └── search/
│   ├── routes/
│   │   └── AppRouter.tsx       # React.lazy + Suspense por vista
│   ├── App.tsx
│   └── main.tsx
├── capacitor.config.ts
├── vite.config.ts
└── tsconfig.app.json
```

Cada feature sigue el mismo patrón interno:

```
features/<nombre>/
├── components/   # UI exclusiva de esa feature
├── hooks/        # Lógica de esa feature (cálculos, formularios)
└── views/        # La pantalla completa, importada por el router
```

## 3. Arquitectura

### Por qué tocar una cosa no rompe otra

**`services/`** es la única capa que sabe que existe Supabase. Cada entidad
tiene su propio archivo (`clientsService.ts`, `appointmentsService.ts`...)
con la conversión entre el tipo de la app (camelCase) y la fila de Supabase
(snake_case). Si un día se sustituye Supabase por un backend propio, solo
se reescribe esta carpeta — ningún componente ni store lo nota.

**`store/`** conecta `services/` con React. Cada store sigue siempre el
mismo patrón de 3 pasos en cada mutación:

```
1. Actualiza el estado en memoria (Zustand) -> UI instantánea
2. Persiste en localStorage (persistDB) -> sobrevive a recargas
3. Sube a Supabase en background -> si falla, queda en la cola offline
```

**`features/`** mantiene cada módulo de negocio aislado. Un cambio en
`agenda/` no puede romper `clients/` porque no se importan entre sí salvo
a través de barrel exports explícitos (y solo donde realmente se reutiliza
algo, como `AppointmentCard` entre Dashboard/Agenda/Clientes/Buscador).

### Sincronización offline

Migración 1:1 de la cola offline que ya funcionaba en la PWA, ahora tipada:

- `useOnlineStatus` — hook reactivo a `online`/`offline` del navegador
- `useSyncQueue` — dispara sync automático al montar la app y al recuperar conexión
- `syncQueueService.ts` — guarda operaciones fallidas en localStorage y las reintenta en orden FIFO

### ¿Por qué no hay backend propio (Node/Express)?

No hace falta. El frontend habla directamente con Supabase, que está
diseñado para eso (Row Level Security hace de guardián en vez de un
servidor intermedio). Haría falta un backend propio solo si en el futuro
se necesita lógica de negocio que no se debe exponer al cliente, tareas
programadas (recordatorios automáticos — eso se resolvería con Supabase
Edge Functions, no con un servidor propio), o integraciones de pago.

## 4. Configuración de Supabase

1. Copia `.env.example` a `.env.local`
2. Rellena con tus credenciales:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

3. El schema de tablas es el mismo `setup.sql` que ya usa la PWA original
   (clients, services, appointments, config) — no requiere cambios.

## 5. Desarrollo local

```bash
npm install
npm run dev          # servidor de desarrollo en http://localhost:5173
npm run build         # build de producción en /dist
npx tsc --noEmit -p tsconfig.app.json   # solo comprobar tipos, sin compilar
```

## 6. Generar el APK con Android Studio

La plataforma Android ya está generada (`/android`) y sincronizada con el
último build web. Para generar el APK necesitas Android Studio instalado
en tu ordenador (este entorno no puede compilar APKs, solo generar el
proyecto):

```bash
# 1. Cada vez que cambies código web, reconstruye y sincroniza:
npm run build
npx cap sync android

# 2. Abre el proyecto nativo en Android Studio:
npx cap open android

# 3. Desde Android Studio: Build > Build Bundle(s) / APK(s) > Build APK(s)
#    El APK firmado para Google Play se genera con Build > Generate Signed Bundle/APK
```

### Antes de publicar en Google Play

- Cambia `appId` en `capacitor.config.ts` de `com.glambook.app` a tu propio
  identificador de paquete si vas a usar tu cuenta de desarrollador
- Genera una keystore propia para firmar el APK (Android Studio te guía en
  el asistente "Generate Signed Bundle/APK")
- Los iconos ya están generados en todas las densidades
  (`mipmap-mdpi` a `mipmap-xxxhdpi`) a partir de `icon-512.png`

## 7. Estado de la migración

Funcionalidades migradas al 100% respecto a la PWA original:

- [x] Dashboard (saludo, stats, cumpleaños, pendientes de reagendar, citas de mañana, citas de hoy)
- [x] Agenda con strip de días infinito y deslizable
- [x] Timeline visual con huecos libres tocables
- [x] Formulario de cita con buscador de clienta autocompletado
- [x] Selector de hora que bloquea solapamientos
- [x] Historial de cambios de estado con motivo
- [x] Repetir cita (recuerda intervalo preferido por clienta)
- [x] Cancelar día completo
- [x] Clientes con ordenación (A-Z, última visita, gastado, nº citas)
- [x] Ficha de cliente con servicio favorito calculado automáticamente
- [x] Estadísticas con gráficas (ingresos 6 meses, top servicios, top clientes)
- [x] Ajustes (negocio, servicios, horarios laborales, tema claro/oscuro/sistema)
- [x] Sincronización offline con cola de reintentos automáticos
- [x] Plataforma Android generada y sincronizada con Capacitor

Mejoras posteriores a la migración (puntos 1-5 de la hoja de ruta):

- [x] Recordatorios de WhatsApp con estado enviado/sin enviar (Inicio y detalle de cita)
- [x] Felicitación de cumpleaños por WhatsApp desde el Inicio
- [x] "Completar cita" → propone agendar la siguiente (reusa el flujo de Repetir)
- [x] Clientas por recuperar (win-back): detecta quién lleva más de su intervalo sin volver
- [x] Inicio reordenado: alertas como filas slim plegables ordenadas por urgencia
- [x] Nav reducida a 4 pestañas; calendario fusionado en Agenda; export PDF y buscador global retirados
- [x] Validación de datos en todos los formularios (cliente, cita, servicio, negocio)
- [x] Copia de seguridad / restauración de toda la base de datos en JSON
- [x] Badge de sincronización "inteligente" (solo visible si hay pendientes/error/offline)

Pendiente (no estaba en el alcance de esta migración, evaluar después):
- [ ] Onboarding inicial (punto 6, fuera de alcance acordado)
- [ ] Empujar a Supabase los datos restaurados desde una copia (el restore es local)
- [ ] Plataforma iOS (`npx cap add ios`, requiere macOS + Xcode)
- [ ] Notificaciones push nativas (aparcado, ver conversación previa)
- [ ] Recordatorios automáticos por WhatsApp (aparcado por coste)

## 8. Próximos pasos sugeridos

Con la base ya migrada y modular, el momento es ideal para:

1. **Errores en línea por campo** — la validación ya corre en todos los
   formularios (vía `utils/validators.ts`), pero muestra el error como toast.
   Falta conectar el `error` que ya soportan `Input`/`Select`/`Textarea`
   para resaltar el campo concreto en vez de un aviso global
2. **Tests** — la separación en `services/`/`store`/`utils` puros hace que
   ahora sí sea viable escribir tests unitarios sin mockear media app
3. **Revisión de UX** — con la base sólida, es el momento de pulir detalles
   visuales que se fueron posponiendo durante la migración
