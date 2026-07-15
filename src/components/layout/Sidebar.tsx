import { NavLink, useNavigate } from 'react-router-dom';
import { IconPlus, IconSettings, IconSparkles } from '@tabler/icons-react';
import { NAV_ITEMS } from './BottomNav';
import { todayLongLabel } from './Header';
import { SyncBadge } from './SyncBadge';
import { AppLogo } from '@/components/ui';
import { useConfigStore } from '@/store/useConfigStore';
import { useFabStore } from '@/store/useFabStore';
import { useBookingRequests } from '@/features/appointments/hooks/useBookingRequests';

interface SidebarProps {
  /** Si es true, la vista activa escucha el FAB (Inicio y Agenda) y el botón "Nueva cita" lo dispara directamente. */
  fabActive?: boolean;
}

/**
 * Navegación lateral de escritorio (>= lg). Sustituye en pantalla grande al
 * trío Header + BottomNav + FAB del móvil: marca y fecha arriba, las mismas
 * pestañas del BottomNav en vertical, y Ajustes + SyncBadge abajo. El botón
 * "Nueva cita" reutiliza el mismo puente useFabStore que el FAB móvil, así
 * que la vista activa reacciona igual sin lógica nueva.
 */
export function Sidebar({ fabActive }: SidebarProps) {
  const businessName = useConfigStore((s) => s.config.businessName);
  const pressFab = useFabStore((s) => s.pressFab);
  const navigate = useNavigate();
  const requestCount = useBookingRequests().length;

  // El botón está SIEMPRE (si apareciera y desapareciera según la pestaña, el
  // menú daría saltos). En vistas que no escuchan el FAB lleva a la Agenda con
  // el diálogo de añadir ya abierto (?add=1, lo lee AgendaView al montar).
  function handleNewAppointment() {
    if (fabActive) pressFab();
    else navigate('/agenda?add=1');
  }

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    [
      'flex items-center gap-3 rounded-glam px-3 py-2.5 text-[14px] font-bold transition-colors',
      isActive ? 'bg-rose-dim text-rose' : 'text-text-2 hover:bg-bg-3',
    ].join(' ');

  return (
    <aside className="hidden w-64 shrink-0 flex-col lg:flex lg:m-3 lg:h-[calc(100%-1.5rem)] lg:rounded-glam-xl lg:border lg:border-border lg:bg-bg-2/80 lg:shadow-glam-lg lg:backdrop-blur-xl">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <AppLogo size={40} />
        <div className="min-w-0">
          <div className="truncate font-display text-[16px] font-bold leading-tight text-text">{businessName}</div>
          <div className="mt-0.5 text-[12px] text-text-3">{todayLongLabel()}</div>
        </div>
      </div>

      <div className="px-4 pb-4">
        <button
          onClick={handleNewAppointment}
          className="flex w-full items-center justify-center gap-2 rounded-glam bg-accent-grad py-2.5 text-[14px] font-bold text-white shadow-glam transition-opacity hover:opacity-90 active:opacity-80"
        >
          <IconPlus size={18} /> Nueva cita
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={navItemClass}>
            <Icon size={20} /> <span className="flex-1">{label}</span>
            {/* Badge de solicitudes de reserva pendientes en la pestaña Agenda. */}
            {to === '/agenda' && requestCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red px-1.5 text-[11px] font-bold leading-none text-white">
                {requestCount}
              </span>
            )}
          </NavLink>
        ))}
        {/* Oportunidades: entrada propia solo en escritorio (en móvil se llega
            desde el acceso del Inicio, sin ocupar sitio en la barra inferior). */}
        <NavLink to="/oportunidades" className={navItemClass}>
          <IconSparkles size={20} /> <span className="flex-1">Oportunidades</span>
        </NavLink>
      </nav>

      <div className="flex items-center gap-2 border-t border-border px-4 py-3">
        <NavLink to="/ajustes" className={(state) => [navItemClass(state), 'flex-1'].join(' ')}>
          <IconSettings size={20} /> Ajustes
        </NavLink>
        <SyncBadge />
      </div>
    </aside>
  );
}
