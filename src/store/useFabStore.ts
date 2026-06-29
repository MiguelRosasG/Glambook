import { create } from 'zustand';

interface FabState {
  /** Incrementa cada vez que se pulsa el FAB. Las vistas escuchan este contador con un useEffect. */
  trigger: number;
  pressFab: () => void;
}

/**
 * Pequeño store "puente" entre el FAB (que vive en AppShell, fuera de
 * cada vista) y la vista activa (Dashboard/Agenda), que es quien sabe
 * abrir su propio formulario de nueva cita. Evita que AppShell tenga que
 * conocer la lógica de citas — solo incrementa un contador, y la vista
 * decide qué hacer al verlo cambiar.
 */
export const useFabStore = create<FabState>((set, get) => ({
  trigger: 0,
  pressFab: () => set({ trigger: get().trigger + 1 }),
}));
