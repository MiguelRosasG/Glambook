import { useState, useEffect, type ReactNode } from 'react';
import { IconX } from '@tabler/icons-react';
import { useConfirmStore } from './ConfirmSheet';
import { usePickerStore } from '@/store/usePickerStore';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Si hay otra hoja abierta encima, esta se echa hacia atrás (efecto apilado iOS). */
  behind?: boolean;
}

/**
 * Panel deslizante desde abajo. Usa isVisible (con RAF) para garantizar
 * que siempre hay un frame inicial oculto y la transición se reproduce
 * aunque el componente monte con open=true (caso key-remount al editar).
 */
export function Drawer({ open, onClose, title, children, footer, behind }: DrawerProps) {
  const [isVisible, setIsVisible] = useState(false);
  // Si hay un ConfirmSheet abierto encima de este drawer, también se echa hacia
  // atrás (mismo efecto apilado que cuando se abre otra hoja sobre él).
  const confirmOpen = useConfirmStore((s) => s.open);
  const pickerOpen = usePickerStore((s) => s.count > 0);
  const recede = behind || (open && (confirmOpen || pickerOpen));

  useEffect(() => {
    if (!open) {
      setIsVisible(false);
      return;
    }
    // Doble RAF: el primer frame garantiza que el estado oculto
    // (translate-y-full) se ha pintado antes de activar la transición.
    // Con un solo RAF, en el WebView de Android el navegador a veces
    // colapsa ambos cambios en el mismo frame y la animación entra "a tirones".
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setIsVisible(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [open]);

  return (
    <>
      <div
        className={[
          'fixed inset-0 z-40 bg-black/35 transition-opacity duration-300',
          open
            ? isVisible
              ? 'opacity-100'
              : 'opacity-0'
            : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={[
          'fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col rounded-t-glam-xl bg-bg-2 shadow-glam-lg',
          'origin-top transform-gpu will-change-transform transition-transform duration-300 ease-out',
          isVisible ? (recede ? '-translate-y-3 scale-[0.94]' : 'translate-y-0') : 'translate-y-full',
        ].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-9 rounded-full bg-border-2" />
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <span className="font-display text-[18px] font-bold text-text">{title}</span>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-2 hover:bg-bg-3"
            aria-label="Cerrar"
          >
            <IconX size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex gap-2.5 border-t border-border px-5 py-4">{footer}</div>}
      </div>
    </>
  );
}
