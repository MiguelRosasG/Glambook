import { useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { IconChevronDown, IconCheck } from '@tabler/icons-react';
import { useAnchoredPopover } from './useAnchoredPopover';
import { BottomSheet } from './BottomSheet';

export interface SelectMenuOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectMenuProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectMenuOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  /** 'popover': desplegable anclado al campo (listas cortas). 'sheet': hoja desde abajo (móvil, listas largas). */
  variant?: 'popover' | 'sheet';
  /** Alineación del texto de cada opción. 'center' va bien para listas de valores cortos como horas. */
  optionAlign?: 'left' | 'center';
  /** Clases extra para el contenedor raíz (p. ej. ancho fijo o quitar el margen al usarlo como filtro). */
  className?: string;
  /** Tamaño del campo. 'sm' es más compacto, pensado para filtros junto a otros botones. */
  size?: 'sm' | 'md';
}

/**
 * Desplegable propio (sustituye al <select> nativo). Dos presentaciones:
 * - 'popover': panel flotante anclado al campo, en portal para no recortarse.
 * - 'sheet': BottomSheet que sube desde abajo, más cómodo con el pulgar.
 */
export function SelectMenu({
  label,
  value,
  onChange,
  options,
  placeholder = '— Selecciona —',
  hint,
  error,
  disabled,
  variant = 'popover',
  optionAlign = 'left',
  className = '',
  size = 'md',
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const anchor = useAnchoredPopover(variant === 'popover' && open, triggerRef, panelRef, close);

  const selected = options.find((o) => o.value === value);

  const panelStyle = anchor
    ? {
        left: anchor.left,
        width: anchor.width,
        ...(anchor.openUp ? { bottom: window.innerHeight - anchor.top + 4 } : { top: anchor.bottom + 4 }),
      }
    : undefined;

  function handlePick(v: string) {
    onChange(v);
    setOpen(false);
  }

  return (
    // Si el llamante pasa className, reemplaza el margen por defecto (así un
    // filtro puede quitarlo sin pelear con la especificidad de Tailwind).
    <div className={className || 'mb-3.5'}>
      {label && <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-text-2">{label}</label>}
      <button
        type="button"
        ref={triggerRef}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={[
          'flex w-full items-center justify-between gap-2 rounded-glam border-[1.5px] text-left font-sans',
          size === 'sm' ? 'px-3 py-2 text-[13px]' : 'px-3.5 py-3 text-[15px]',
          'transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          open ? 'border-rose bg-bg-2' : error ? 'border-red bg-bg-3' : 'border-transparent bg-bg-3',
          selected ? 'text-text' : 'text-text-3',
        ].join(' ')}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <IconChevronDown size={16} className={['shrink-0 text-text-3 transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>
      {error ? <p className="mt-1 text-[11px] text-red">{error}</p> : hint ? <p className="mt-1 text-[11px] text-text-3">{hint}</p> : null}

      {variant === 'sheet' ? (
        <BottomSheet open={open} onClose={close} title={label ?? placeholder}>
          <OptionList options={options} value={value} onPick={handlePick} size="lg" align={optionAlign} />
        </BottomSheet>
      ) : (
        open &&
        anchor &&
        createPortal(
          <div
            ref={panelRef}
            className="anim-pop fixed z-[1000] max-h-60 overflow-y-auto rounded-glam border-[1.5px] border-border-2 bg-bg-2 py-1 shadow-glam-lg"
            style={panelStyle}
          >
            <OptionList options={options} value={value} onPick={handlePick} size="sm" align={optionAlign} />
          </div>,
          document.body,
        )
      )}
    </div>
  );
}

function OptionList({
  options,
  value,
  onPick,
  size,
  align = 'left',
}: {
  options: SelectMenuOption[];
  value: string;
  onPick: (value: string) => void;
  size: 'sm' | 'lg';
  align?: 'left' | 'center';
}) {
  if (options.length === 0) {
    return <div className="px-3.5 py-3 text-center text-[13px] text-text-3">Sin opciones</div>;
  }
  const centered = align === 'center';
  return (
    <>
      {options.map((o) => {
        const isSel = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            disabled={o.disabled}
            onClick={() => onPick(o.value)}
            className={[
              'relative flex w-full items-center gap-2 transition-colors',
              centered ? 'justify-center text-center' : 'justify-between text-left',
              size === 'lg' ? 'rounded-glam px-3.5 py-3.5 text-[15px]' : 'px-3.5 py-2.5 text-[14px]',
              o.disabled
                ? 'cursor-not-allowed text-text-3 line-through opacity-60'
                : isSel
                  ? 'font-bold text-rose'
                  : 'text-text hover:bg-bg-3 active:bg-bg-3',
            ].join(' ')}
          >
            <span className="truncate">{o.label}</span>
            {isSel &&
              (centered ? (
                <IconCheck size={16} className="absolute right-3.5 shrink-0 text-rose" />
              ) : (
                <IconCheck size={16} className="shrink-0 text-rose" />
              ))}
          </button>
        );
      })}
    </>
  );
}
