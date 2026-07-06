import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { Fab } from './Fab';
import { useFabStore } from '@/store/useFabStore';
import { TrialBanner } from '@/features/billing/components/TrialBanner';

interface AppShellProps {
  title?: string;
  headerActions?: ReactNode;
  children: ReactNode;
  /** Si es true, muestra el botón flotante de "+" sobre el BottomNav (Dashboard y Agenda). */
  showFab?: boolean;
  /** Si se pasa, el Header muestra un botón de volver en vez del nombre del negocio (páginas de detalle). */
  onBack?: () => void;
}

/**
 * Estructura común de toda página: Header arriba, contenido scrollable,
 * BottomNav abajo. El FAB, cuando se muestra, solo incrementa un contador
 * en useFabStore — es la vista activa (Dashboard/Agenda) quien escucha
 * ese contador y decide abrir su propio formulario de nueva cita.
 *
 * Nota: el buscador global se quitó a propósito. Ahora cada ficha de
 * cliente muestra directamente sus citas (ver ClientDetailView), así que
 * un buscador aparte resultaba redundante.
 */
export function AppShell({ title, headerActions, children, showFab, onBack }: AppShellProps) {
  const pressFab = useFabStore((s) => s.pressFab);
  const location = useLocation();

  return (
    <div className="flex h-full flex-col">
      <Header title={title} actions={headerActions} onBack={onBack} />
      <TrialBanner />
      <main className="flex-1 overflow-x-hidden overflow-y-auto">
        {/* Ancho máximo centrado: en móvil no afecta (pantalla < 560px), pero en
            tablet/plegable evita la columna estirada e ilegible. */}
        <div key={location.key} className="anim-page mx-auto w-full max-w-[560px] overflow-x-hidden">
          {children}
        </div>
      </main>
      {showFab && <Fab onClick={pressFab} />}
      <BottomNav />
    </div>
  );
}
