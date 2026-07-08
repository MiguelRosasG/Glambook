import { create } from 'zustand';
import type { ReactNode } from 'react';

type ConfirmStyle = 'danger' | 'primary';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmStyle?: ConfirmStyle;
  onConfirm: () => void;
}

interface ConfirmState {
  open: boolean;
  options: ConfirmOptions | null;
  show: (options: ConfirmOptions) => void;
  hide: () => void;
}

/**
 * Store del modal de confirmación, invocable desde cualquier lugar sin
 * necesitar contexto de React. Sustituye a window.confirm() en toda la
 * app — migración directa de showConfirm() de la PWA original.
 *
 * Uso: confirmAction({ title: '...', message: '...', onConfirm: () => {...} })
 */
export const useConfirmStore = create<ConfirmState>((set) => ({
  open: false,
  options: null,
  show: (options) => set({ open: true, options }),
  hide: () => set({ open: false }),
}));

/** Helper directo, equivalente a showConfirm() de la PWA original. */
export function confirmAction(options: ConfirmOptions): void {
  useConfirmStore.getState().show(options);
}

const STYLE_CLASSES: Record<ConfirmStyle, string> = {
  danger: 'bg-red-dim text-red',
  primary: 'bg-rose text-white',
};

/**
 * Bottom-sheet de confirmación, montado una sola vez en App.tsx. Reemplaza
 * el window.confirm() nativo del navegador por el mismo diseño que tenía
 * la PWA original: hoja deslizante desde abajo con handle, título, mensaje
 * y dos botones de acción.
 */
export function ConfirmSheet(): ReactNode {
  const { open, options, hide } = useConfirmStore();

  function handleConfirm() {
    hide();
    options?.onConfirm();
  }

  return (
    <>
      <div
        className={[
          'fixed inset-0 z-[900] bg-black/45 transition-opacity',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={hide}
      />
      <div
        className={[
          'fixed inset-x-0 bottom-0 z-[901] mx-auto w-full max-w-[480px] rounded-t-glam-xl bg-bg-2 shadow-glam-lg',
          'lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:mx-0 lg:w-[420px] lg:rounded-glam-xl',
          'transition-[transform,translate,scale,opacity] duration-300 ease-out',
          'pb-[calc(20px+env(safe-area-inset-bottom,0px))] lg:pb-6',
          !open ? 'pointer-events-none' : '',
          open
            ? 'translate-y-0 lg:-translate-x-1/2 lg:-translate-y-1/2'
            : // opacity-0 también en móvil: la sombra del panel cerrado asomaba por
              // el borde inferior de la pantalla (ver nota equivalente en Drawer).
              'translate-y-full opacity-0 lg:-translate-x-1/2 lg:translate-y-[calc(-50%+1.25rem)] lg:scale-[0.98]',
        ].join(' ')}
      >
        <div className="mx-auto mt-3 h-1 w-9 rounded-full bg-bg-4 lg:hidden" />
        {options && (
          <>
            <div className="px-6 pb-2 pt-5">
              <h3 className="mb-1.5 text-[18px] font-bold text-text">{options.title}</h3>
              <p className="whitespace-pre-line text-[14px] leading-relaxed text-text-2">{options.message}</p>
            </div>
            {/* En escritorio los botones van en fila, confirmar a la derecha. */}
            <div className="flex flex-col gap-2 px-5 pt-4 lg:flex-row-reverse">
              <button
                onClick={handleConfirm}
                className={[
                  'w-full rounded-glam-lg py-3.5 text-[15px] font-semibold transition-opacity active:opacity-75',
                  STYLE_CLASSES[options.confirmStyle ?? 'danger'],
                ].join(' ')}
              >
                {options.confirmLabel ?? 'Confirmar'}
              </button>
              <button
                onClick={hide}
                className="w-full rounded-glam-lg bg-bg-3 py-3.5 text-[15px] font-semibold text-text-2 transition-opacity active:opacity-75"
              >
                {options.cancelLabel ?? 'Cancelar'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
