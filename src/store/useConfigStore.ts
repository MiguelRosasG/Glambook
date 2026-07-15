import { create } from 'zustand';
import type { BusinessConfig } from '@/types';
import { DEFAULT_CONFIG } from '@/types';
import { pushConfig } from '@/services/configService';
import { persistDB } from './persistDB';

interface ConfigState {
  config: BusinessConfig;
  setConfig: (config: BusinessConfig) => void;
  updateConfig: (patch: Partial<BusinessConfig>) => void;
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  config: DEFAULT_CONFIG,

  setConfig: (config) => {
    // Fusiona con los defaults para que las cuentas guardadas antes de añadir un
    // campo nuevo (p. ej. las reglas de reserva) lo hereden en vez de quedar en
    // undefined y romper la UI.
    const merged = { ...DEFAULT_CONFIG, ...config };
    set({ config: merged });
    persistDB({ config: merged });
  },

  updateConfig: (patch) => {
    const config = { ...get().config, ...patch };
    set({ config });
    persistDB({ config });
    void pushConfig(config);
  },
}));
