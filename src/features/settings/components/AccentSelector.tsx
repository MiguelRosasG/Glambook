import { useUIStore, type AccentPalette } from '@/store/useUIStore';

const ACCENT_OPTIONS: { value: AccentPalette; label: string; from: string; to: string }[] = [
  { value: 'terracota', label: 'Terracota', from: '#d97350', to: '#e59a6b' },
  { value: 'rosa', label: 'Rosa', from: '#d16a86', to: '#e59ab0' },
  { value: 'ambar', label: 'Ámbar', from: '#cf9233', to: '#e5be6b' },
  { value: 'salvia', label: 'Salvia', from: '#5f9070', to: '#93bd9f' },
];

/**
 * Selector del color principal de la app (paleta de acento). Cambia toda la
 * interfaz al instante (botones, hero, FAB, pestaña activa...) y se guarda como
 * preferencia. Cada opción muestra su degradado real.
 */
export function AccentSelector() {
  const accent = useUIStore((s) => s.accent);
  const setAccent = useUIStore((s) => s.setAccent);

  return (
    <div className="grid grid-cols-4 gap-2">
      {ACCENT_OPTIONS.map(({ value, label, from, to }) => {
        const selected = accent === value;
        return (
          <button
            key={value}
            onClick={() => setAccent(value)}
            className={[
              'flex flex-col items-center gap-1.5 rounded-glam border-[1.5px] px-1 py-2.5 transition-colors',
              selected ? 'border-rose bg-rose-dim' : 'border-border-2 bg-bg-3',
            ].join(' ')}
          >
            <span
              className="h-7 w-7 rounded-full"
              style={{
                backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
                boxShadow: selected ? '0 0 0 2px var(--color-bg-2), 0 0 0 3.5px var(--color-rose)' : undefined,
              }}
            />
            <span className={['text-[11px] font-bold', selected ? 'text-rose' : 'text-text-2'].join(' ')}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
