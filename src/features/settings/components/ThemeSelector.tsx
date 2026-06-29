import { IconSun, IconMoon, IconDeviceDesktop } from '@tabler/icons-react';
import { useUIStore } from '@/store/useUIStore';
import type { ThemeMode } from '@/types';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof IconSun }[] = [
  { value: 'light', label: 'Claro', icon: IconSun },
  { value: 'dark', label: 'Oscuro', icon: IconMoon },
  { value: 'system', label: 'Sistema', icon: IconDeviceDesktop },
];

/** Selector de tema claro/oscuro/sistema, equivalente al segmented control de la PWA original. */
export function ThemeSelector() {
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);

  return (
    <div className="flex gap-2">
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          className={[
            'flex flex-1 items-center justify-center gap-1.5 rounded-glam border-[1.5px] px-2 py-2 transition-colors',
            theme === value ? 'border-rose bg-rose-dim text-rose' : 'border-border-2 bg-bg-3 text-text-2',
          ].join(' ')}
        >
          <Icon size={16} />
          <span className="text-[13px] font-bold">{label}</span>
        </button>
      ))}
    </div>
  );
}
