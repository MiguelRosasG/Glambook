import { IconPlus } from '@tabler/icons-react';

interface FabProps {
  onClick: () => void;
  /** Texto accesible para lectores de pantalla, ya que el botón solo muestra un icono. */
  label?: string;
}

/**
 * Botón flotante de acción principal (crear cita), fijo en la esquina
 * inferior derecha sobre el BottomNav. Equivalente al FAB de la PWA original.
 */
export function Fab({ onClick, label = 'Nueva cita' }: FabProps) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent-grad text-white shadow-glam-fab transition-transform active:scale-95 lg:hidden"
    >
      <IconPlus size={26} />
    </button>
  );
}
