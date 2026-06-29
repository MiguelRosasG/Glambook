import { IconCheck, IconX, IconInfoCircle } from '@tabler/icons-react';
import { useToastStore } from '@/store/useToastStore';

const ICON_BY_TYPE = {
  success: <IconCheck size={16} />,
  error: <IconX size={16} />,
  info: <IconInfoCircle size={16} />,
};

// Estilo "pill" oscuro con borde de color por tipo (snackbar): se ve igual de
// bien sobre tema claro u oscuro y resulta más cuidado que el relleno sólido.
const STYLE_BY_TYPE = {
  success: 'bg-[#0e2818] text-white ring-1 ring-inset ring-green/60',
  error: 'bg-[#2a0d12] text-white ring-1 ring-inset ring-red/60',
  info: 'bg-[#1c1c20] text-white ring-1 ring-inset ring-white/15',
};

const ICON_COLOR_BY_TYPE = {
  success: 'text-green',
  error: 'text-red',
  info: 'text-text-3',
};

/** Renderiza la pila de toasts activos. Se monta una sola vez en App.tsx. */
export function ToastStack() {
  const toasts = useToastStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[100] flex flex-col items-center gap-2 px-4"
      style={{ top: 'calc(1rem + env(safe-area-inset-top, 0px))' }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={[
            'anim-toast pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold shadow-glam-lg',
            STYLE_BY_TYPE[t.type],
          ].join(' ')}
        >
          <span className={ICON_COLOR_BY_TYPE[t.type]}>{ICON_BY_TYPE[t.type]}</span>
          {t.message}
        </div>
      ))}
    </div>
  );
}
