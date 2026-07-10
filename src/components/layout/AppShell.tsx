import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { Fab } from './Fab';
import { useFabStore } from '@/store/useFabStore';
import { TrialBanner } from '@/features/billing/components/TrialBanner';

interface AppShellProps {
  title?: string;
  headerActions?: ReactNode;
  children: ReactNode;
  /** Si es true, muestra el botón flotante de "+" sobre el BottomNav (Dashboard y Agenda). */
  showFab?: boolean;
  /**
   * Ancho del contenido en escritorio. 'md' = lectura (Ajustes, fichas);
   * 'xl' = vistas con composición de escritorio (Inicio, Clientes, Ingresos);
   * 'full' = ancho completo (agenda en columnas). En móvil no cambia nada.
   */
  desktopWidth?: 'md' | 'xl' | 'full';
  /** Si se pasa, el Header muestra un botón de volver en vez del nombre del negocio (páginas de detalle). */
  onBack?: () => void;
}

/**
 * Estructura común de toda página. En móvil: Header arriba, contenido
 * scrollable, BottomNav abajo. En escritorio (>= lg): Sidebar a la izquierda
 * y contenido ancho; Header, BottomNav y FAB se ocultan por CSS (todos los
 * cambios de escritorio son aditivos, la experiencia móvil no cambia).
 * El FAB, cuando se muestra, solo incrementa un contador
 * en useFabStore — es la vista activa (Dashboard/Agenda) quien escucha
 * ese contador y decide abrir su propio formulario de nueva cita.
 *
 * Nota: el buscador global se quitó a propósito. Ahora cada ficha de
 * cliente muestra directamente sus citas (ver ClientDetailView), así que
 * un buscador aparte resultaba redundante.
 */
const DESKTOP_WIDTH_CLASS: Record<'md' | 'xl' | 'full', string> = {
  md: 'lg:max-w-[860px]',
  xl: 'lg:max-w-[1120px]',
  full: 'lg:max-w-none',
};

export function AppShell({ title, headerActions, children, showFab, desktopWidth = 'md', onBack }: AppShellProps) {
  const pressFab = useFabStore((s) => s.pressFab);
  const location = useLocation();

  return (
    <div className="flex h-full">
      <Sidebar fabActive={showFab} />
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <Header title={title} actions={headerActions} onBack={onBack} />
        <TrialBanner />
        <main className="flex-1 overflow-x-hidden overflow-y-auto">
          {/* Ancho máximo centrado: en móvil no afecta (pantalla < 560px), pero en
              tablet/plegable evita la columna estirada e ilegible. En escritorio
              se ensancha a un ancho cómodo de lectura/trabajo. */}
          <div
            key={location.key}
            className={[
              'anim-page mx-auto w-full max-w-[560px] overflow-x-hidden',
              // Espacio inferior en móvil para que el nav flotante (que ahora
              // va por encima del contenido, fixed) no tape el final. En
              // escritorio el nav no existe, así que se anula.
              'pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0',
              DESKTOP_WIDTH_CLASS[desktopWidth],
            ].join(' ')}
          >
            {children}
          </div>
        </main>
        {showFab && <Fab onClick={pressFab} />}
        <BottomNav />
      </div>
    </div>
  );
}
