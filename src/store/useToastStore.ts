import { create } from 'zustand';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastState {
  toasts: ToastItem[];
  show: (message: string, type?: ToastType) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

/**
 * Store mínimo para notificaciones tipo toast, invocable desde cualquier
 * servicio/store/componente sin necesitar contexto de React.
 * Uso: useToastStore.getState().show('Cita creada ✨', 'success')
 */
export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, type = 'info') => {
    const id = nextId++;
    set({ toasts: [...get().toasts, { id, message, type }] });
    setTimeout(() => get().dismiss(id), 3000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

/** Helper directo, equivalente a la función global toast() de la PWA original. */
export function toast(message: string, type: ToastType = 'info'): void {
  useToastStore.getState().show(message, type);
}
