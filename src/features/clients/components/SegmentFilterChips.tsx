import { SEGMENT_META, SEGMENT_ORDER, type ClientSegment } from '../clientSegments';

interface SegmentFilterChipsProps {
  value: ClientSegment | null;
  counts: Record<ClientSegment, number>;
  onChange: (segment: ClientSegment | null) => void;
}

/**
 * Chips de filtro por segmento automático. Solo aparecen los segmentos que
 * tienen al menos un cliente, más "Todos" para limpiar el filtro.
 */
export function SegmentFilterChips({ value, counts, onChange }: SegmentFilterChipsProps) {
  const present = SEGMENT_ORDER.filter((seg) => (counts[seg] ?? 0) > 0);
  if (present.length === 0) return null;

  return (
    <div className="flex gap-1.5 overflow-x-auto px-5 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <Chip label="Todos" selected={value === null} onClick={() => onChange(null)} />
      {present.map((seg) => {
        const meta = SEGMENT_META[seg];
        return (
          <Chip
            key={seg}
            label={`${meta.label} ${counts[seg]}`}
            title={meta.hint}
            selected={value === seg}
            selectedClass={meta.chipClass}
            onClick={() => onChange(value === seg ? null : seg)}
          />
        );
      })}
    </div>
  );
}

function Chip({
  label,
  selected,
  selectedClass,
  title,
  onClick,
}: {
  label: string;
  selected: boolean;
  selectedClass?: string;
  title?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={[
        'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors',
        selected ? (selectedClass ?? 'bg-rose text-white') : 'bg-bg-3 text-text-3 hover:text-text-2',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
