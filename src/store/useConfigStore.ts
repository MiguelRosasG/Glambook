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
    set({ config });
    persistDB({ config });
  },

  updateConfig: (patch) => {
    const config = { ...get().config, ...patch };
    set({ config });
    persistDB({ config });
    void pushConfig(config);
  },
}));
