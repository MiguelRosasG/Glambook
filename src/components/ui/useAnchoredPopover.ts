import { useState, useLayoutEffect, useCallback, type RefObject } from 'react';

export interface PopoverAnchor {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  /** true si no cabe abajo y conviene abrir hacia arriba. */
  openUp: boolean;
}

/**
 * Posiciona un popover (renderizado en un portal con position:fixed) anclado a
 * un trigger. Se renderiza en portal a propósito: así no lo recorta el
 * `overflow-y-auto` del Drawer que lo contiene. Gestiona reposición al hacer
 * scroll/resize y cierre por click fuera o Escape mientras `open` es true.
 *
 * El estado `open` lo gestiona el componente (no el hook), para poder
 * desactivar los listeners cuando el selector se muestra como BottomSheet.
 */
export function useAnchoredPopover<T extends HTMLElement, P extends HTMLElement>(
  open: boolean,
  triggerRef: RefObject<T | null>,
  panelRef: RefObject<P | null>,
  onClose: () => void,
  estimatedHeight = 260,
): PopoverAnchor | null {
  const [anchor, setAnchor] = useState<PopoverAnchor | null>(null);

  const reposition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const openUp = spaceBelow < estimatedHeight && r.top > spaceBelow;
    setAnchor({ top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, openUp });
  }, [triggerRef, estimatedHeight]);

  useLayoutEffect(() => {
    if (!open) {
      setAnchor(null);
      return;
    }
    reposition();
    const handler = () => reposition();
    window.addEventListener('scroll', handler, true);
    window.addEventListener('resize', handler);
    function onDown(e: MouseEvent) {
      if (triggerRef.current?.contains(e.target as Node)) return;
      if (panelRef.current?.contains(e.target as Node)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', handler, true);
      window.removeEventListener('resize', handler);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, reposition, onClose, triggerRef, panelRef]);

  return anchor;
}
