import { create } from 'zustand';
import { STORAGE_KEYS } from '@/config/storageKeys';
import type { ThemeMode } from '@/types';
import { todayStr } from '@/utils/dateUtils';

/** Paletas de acento seleccionables en Ajustes (cambian el color principal). */
export type AccentPalette = 'terracota' | 'rosa' | 'ambar' | 'salvia';
const ACCENTS: AccentPalette[] = ['terracota', 'rosa', 'ambar', 'salvia'];

interface UIState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  /** Paleta de acento (color principal). Cosmética; persiste en localStorage. */
  accent: AccentPalette;
  setAccent: (accent: AccentPalette) => void;
  /** Fecha actualmente seleccionada en la Agenda (YYYY-MM-DD). */
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  /**
   * Filtro de profesional de la Agenda: null = todo el equipo; un id = solo su
   * agenda (más lo sin asignar, que ocupa a todas). Vive en memoria a propósito:
   * al reabrir la app se vuelve a "Todas" y no puede quedar apuntando a una
   * profesional ya eliminada.
   */
  agendaEmployeeFilter: string | null;
  setAgendaEmployeeFilter: (employeeId: string | null) => void;
  /**
   * Modo de la agenda de rejilla (escritorio/tablet): día en columnas por
   * profesional, o semana completa. En memoria: al reabrir se vuelve a 'day'.
   */
  agendaViewMode: 'day' | 'week';
  setAgendaViewMode: (mode: 'day' | 'week') => void;
}

function loadStoredTheme(): ThemeMode {
  try {
    return (localStorage.getItem(STORAGE_KEYS.THEME) as ThemeMode) || 'light';
  } catch {
    return 'light';
  }
}

function loadStoredAccent(): AccentPalette {
  try {
    const v = localStorage.getItem(STORAGE_KEYS.ACCENT) as AccentPalette | null;
    return v && ACCENTS.includes(v) ? v : 'terracota';
  } catch {
    return 'terracota';
  }
}

/**
 * Estado de UI que no es "datos de negocio" pero necesita ser global:
 * tema visual y fecha seleccionada en la agenda. El tema persiste aparte
 * en su propia clave de localStorage (igual que en la PWA original)
 * porque debe aplicarse antes de que cargue el resto de la app.
 */
export const useUIStore = create<UIState>((set) => ({
  theme: loadStoredTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      /* noop */
    }
    set({ theme });
  },

  accent: loadStoredAccent(),
  setAccent: (accent) => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCENT, accent);
    } catch {
      /* noop */
    }
    set({ accent });
  },

  selectedDate: todayStr(),
  setSelectedDate: (date) => set({ selectedDate: date }),

  agendaEmployeeFilter: null,
  setAgendaEmployeeFilter: (employeeId) => set({ agendaEmployeeFilter: employeeId }),

  agendaViewMode: 'day',
  setAgendaViewMode: (mode) => set({ agendaViewMode: mode }),
}));
