import { NavLink } from 'react-router-dom';
import { IconHome2, IconCalendar, IconUsers, IconChartBar } from '@tabler/icons-react';
import { useBookingRequests } from '@/features/appointments/hooks/useBookingRequests';

/** Pestañas principales de la app. Las comparte el Sidebar de escritorio. */
export const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: IconHome2 },
  { to: '/agenda', label: 'Agenda', icon: IconCalendar },
  { to: '/clientes', label: 'Clientes', icon: IconUsers },
  { to: '/estadisticas', label: 'Ingresos', icon: IconChartBar },
];

/**
 * Barra de navegación inferior, equivalente a .bottom-nav de la PWA original.
 * Usa NavLink de React Router para resaltar automáticamente la pestaña activa.
 */
export function BottomNav() {
  const requestCount = useBookingRequests().length;
  return (
    <nav
      // Cristal contenido: barra translúcida con desenfoque del contenido que
      // pasa por debajo. Es el único acento "glass" de la app (no estorba a la
      // lectura y el coste de blur en un bar pequeño es asumible).
      className="shrink-0 border-t border-border bg-bg-2/85 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.5rem)' }}
    >
      <div className="mx-auto flex max-w-[560px] items-center justify-around px-1 pt-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="flex flex-1 flex-col items-center gap-1 py-1">
            {({ isActive }) => (
              <>
                {/* Píldora activa (estilo Material 3): resalta la pestaña sin gritar. */}
                <span
                  className={[
                    'relative flex h-7 w-14 items-center justify-center rounded-full transition-colors',
                    isActive ? 'bg-rose-dim text-rose' : 'text-text-3',
                  ].join(' ')}
                >
                  <Icon size={22} />
                  {/* Badge de solicitudes de reserva pendientes en la pestaña Agenda. */}
                  {to === '/agenda' && requestCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red px-1 text-[10px] font-bold leading-none text-white">
                      {requestCount}
                    </span>
                  )}
                </span>
                <span
                  className={['text-[11px] font-bold transition-colors', isActive ? 'text-rose' : 'text-text-3'].join(' ')}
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
