import { useState, useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconX } from '@tabler/icons-react';
import { usePickerStore } from '@/store/usePickerStore';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * Hoja pequeña que sube desde abajo, pensada para selectores (hora, fecha...).
 * Se renderiza en un portal a <body> a propósito: así escapa del `transform`
 * del Drawer que la contiene (un position:fixed dentro de un ancestro con
 * transform se posiciona respecto a ese ancestro, no al viewport).
 *
 * Mientras está abierta se registra en usePickerStore para que el Drawer de
 * detrás se eche hacia atrás (mismo efecto apilado que con otra hoja encima).
 */
export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const [isVisible, setIsVisible] = useState(false);
  const push = usePickerStore((s) => s.push);
  const pop = usePickerStore((s) => s.pop);

  useEffect(() => {
    if (!open) {
      setIsVisible(false);
      return;
    }
    push();
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setIsVisible(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      pop();
    };
  }, [open, push, pop]);

  return createPortal(
    <>
      <div
        className={[
          'fixed inset-0 z-[60] bg-black/35 transition-opacity duration-300',
          open && isVisible ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={[
          'fixed inset-x-0 bottom-0 z-[61] flex max-h-[80vh] flex-col rounded-t-glam-xl bg-bg-2 shadow-glam-lg',
          'transform-gpu will-change-transform transition-transform duration-300 ease-out',
          isVisible ? 'translate-y-0' : 'translate-y-full',
        ].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-9 rounded-full bg-border-2" />
        {title && (
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <span className="font-display text-[16px] font-bold text-text">{title}</span>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-text-2 hover:bg-bg-3"
              aria-label="Cerrar"
            >
              <IconX size={18} />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-3 py-2 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">{children}</div>
      </div>
    </>,
    document.body,
  );
}
