import { create } from 'zustand';

interface PickerState {
  /** Nº de bottom-sheets de selección (hora, fecha...) abiertos ahora mismo. */
  count: number;
  push: () => void;
  pop: () => void;
}

/**
 * Lleva la cuenta de los BottomSheet de selección abiertos. Lo usa Drawer para
 * echarse hacia atrás (efecto apilado) cuando se abre uno de estos pickers
 * encima, igual que ya hace con el ConfirmSheet.
 */
export const usePickerStore = create<PickerState>((set) => ({
  count: 0,
  push: () => set((s) => ({ count: s.count + 1 })),
  pop: () => set((s) => ({ count: Math.max(0, s.count - 1) })),
}));
