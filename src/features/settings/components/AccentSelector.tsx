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
    <div className="flex items-center gap-3">
      {ACCENT_OPTIONS.map(({ value, label, from, to }) => {
        const selected = accent === value;
        return (
          <button
            key={value}
            onClick={() => setAccent(value)}
            title={label}
            aria-label={`Color ${label}`}
            aria-pressed={selected}
            className="h-8 w-8 shrink-0 rounded-full transition-transform active:scale-95"
            style={{
              backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
              boxShadow: selected ? '0 0 0 2px var(--color-bg-2), 0 0 0 3.5px var(--color-rose)' : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
