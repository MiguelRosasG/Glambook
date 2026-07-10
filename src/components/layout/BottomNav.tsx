import { NavLink } from 'react-router-dom';
import { IconHome2, IconCalendar, IconUsers, IconChartBar, IconBriefcase } from '@tabler/icons-react';
import { useBookingRequests } from '@/features/appointments/hooks/useBookingRequests';

/** Pestañas principales de la app. Las comparte el Sidebar de escritorio. */
export const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: IconHome2 },
  { to: '/agenda', label: 'Agenda', icon: IconCalendar },
  { to: '/clientes', label: 'Clientes', icon: IconUsers },
  { to: '/negocio', label: 'Negocio', icon: IconBriefcase },
  { to: '/estadisticas', label: 'Ingresos', icon: IconChartBar },
];

/**
 * Navegación inferior FLOTANTE en píldora (estilo moderno tipo Fresha/Booksy
 * y las referencias del dueño): una barra redondeada, translúcida con blur,
 * separada de los bordes y elevada sobre el contenido. Al flotar sobre el
 * contenido que scrollea por debajo, el efecto cristal luce de verdad; por eso
 * AppShell añade espacio inferior en móvil para que nada quede tapado.
 */
export function BottomNav() {
  const requestCount = useBookingRequests().length;
  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center lg:hidden"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.5rem)' }}
    >
      <div className="pointer-events-auto mx-4 flex w-full max-w-[440px] items-center justify-around gap-1 rounded-[22px] border border-border-2/60 bg-bg-2/75 px-2 py-1.5 shadow-glam-lg backdrop-blur-xl">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="flex flex-1 flex-col items-center gap-0.5 py-1">
            {({ isActive }) => (
              <>
                {/* Píldora activa: al estar seleccionada, fondo tintado del acento. */}
                <span
                  className={[
                    'relative flex h-8 items-center justify-center rounded-[13px] px-3 transition-colors',
                    isActive ? 'bg-rose-dim text-rose' : 'text-text-3',
                  ].join(' ')}
                >
                  <Icon size={21} />
                  {/* Badge de solicitudes de reserva pendientes en la pestaña Agenda. */}
                  {to === '/agenda' && requestCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red px-1 text-[10px] font-bold leading-none text-white">
                      {requestCount}
                    </span>
                  )}
                </span>
                <span
                  className={[
                    'text-[10px] font-bold transition-colors',
                    isActive ? 'text-rose' : 'text-text-3',
                  ].join(' ')}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
