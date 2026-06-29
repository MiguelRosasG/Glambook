import { NavLink } from 'react-router-dom';
import { IconHome2, IconCalendar, IconUsers, IconChartBar } from '@tabler/icons-react';

const NAV_ITEMS = [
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
  return (
    <nav
      className="flex shrink-0 items-center justify-around border-t border-border bg-bg-2 px-1 pt-3"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
    >
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            [
              'flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-bold transition-colors',
              isActive ? 'text-rose' : 'text-text-3',
            ].join(' ')
          }
        >
          <Icon size={22} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
