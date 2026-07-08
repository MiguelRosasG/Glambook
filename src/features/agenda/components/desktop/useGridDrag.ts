import { useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { PX_PER_MIN, SNAP_MIN } from './gridParts';
import type { Appointment } from '@/types';

export interface GridDragState {
  appointment: Appointment;
  mode: 'move' | 'resize';
  /** Columna tentativa (en mover; en redimensionar no cambia). */
  colIndex: number;
  startMin: number;
  endMin: number;
}

export interface GridDropResult {
  mode: 'move' | 'resize';
  colIndex: number;
  startMin: number;
  durationMin: number;
}

interface UseGridDragOptions {
  gridStartMin: number;
  gridEndMin: number;
  columnCount: number;
  /** Contenedor de las columnas (el div relative que las envuelve). */
  columnsRef: RefObject<HTMLDivElement | null>;
  onDrop: (appointment: Appointment, drop: GridDropResult) => void;
}

const DRAG_THRESHOLD_PX = 5;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

/**
 * Arrastre de tarjetas en la rejilla de la agenda (mover y redimensionar).
 * Geometría compartida por las vistas día y semana: columnas de igual ancho
 * dentro de `columnsRef` y minutos proporcionales a la altura (PX_PER_MIN).
 *
 * Un pointerdown solo se convierte en arrastre al superar un umbral de
 * movimiento; si no lo supera, el click normal de la tarjeta sigue su curso
 * (abrir el detalle). Tras un arrastre real, `consumeClick()` permite a la
 * tarjeta tragarse ese click fantasma que el navegador dispara al soltar.
 */
export function useGridDrag({ gridStartMin, gridEndMin, columnCount, columnsRef, onDrop }: UseGridDragOptions) {
  const [drag, setDrag] = useState<GridDragState | null>(null);
  // Timestamp del último arrastre terminado: el click fantasma que el navegador
  // dispara al soltar debe ignorarse. Con caducidad: si ese click nunca llega
  // (p. ej. se soltó fuera de la ventana), no debe comerse el siguiente real.
  const suppressClickUntil = useRef(0);

  function beginDrag(
    e: ReactPointerEvent,
    appointment: Appointment,
    itemStartMin: number,
    itemEndMin: number,
    colIndex: number,
    mode: 'move' | 'resize',
  ) {
    if (e.button !== 0) return;
    const container = columnsRef.current;
    if (!container) return;
    e.preventDefault(); // evita selección de texto/imagen al arrastrar

    const originX = e.clientX;
    const originY = e.clientY;
    const duration = itemEndMin - itemStartMin;
    // Punto de agarre dentro de la tarjeta, en minutos: al mover, la tarjeta
    // sigue al puntero sin "saltar" a alinearse con él.
    const rect = container.getBoundingClientRect();
    const grabOffsetMin = gridStartMin + (originY - rect.top) / PX_PER_MIN - itemStartMin;

    let moved = false;
    let last: GridDragState | null = null;

    function handleMove(ev: globalThis.PointerEvent) {
      if (!moved) {
        if (Math.abs(ev.clientX - originX) < DRAG_THRESHOLD_PX && Math.abs(ev.clientY - originY) < DRAG_THRESHOLD_PX) {
          return;
        }
        moved = true;
      }
      const bounds = container!.getBoundingClientRect();

      if (mode === 'move') {
        const colWidth = bounds.width / columnCount;
        const col = clamp(Math.floor((ev.clientX - bounds.left) / colWidth), 0, columnCount - 1);
        let start = gridStartMin + (ev.clientY - bounds.top) / PX_PER_MIN - grabOffsetMin;
        start = Math.round(start / SNAP_MIN) * SNAP_MIN;
        start = clamp(start, gridStartMin, gridEndMin - duration);
        last = { appointment, mode, colIndex: col, startMin: start, endMin: start + duration };
      } else {
        let end = gridStartMin + (ev.clientY - bounds.top) / PX_PER_MIN;
        end = Math.round(end / SNAP_MIN) * SNAP_MIN;
        end = clamp(end, itemStartMin + SNAP_MIN, gridEndMin);
        last = { appointment, mode, colIndex, startMin: itemStartMin, endMin: end };
      }
      setDrag(last);
    }

    function handleUp() {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      setDrag(null);
      if (moved && last) {
        suppressClickUntil.current = Date.now() + 400;
        onDrop(appointment, {
          mode: last.mode,
          colIndex: last.colIndex,
          startMin: last.startMin,
          durationMin: last.endMin - last.startMin,
        });
      }
    }

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  }

  /**
   * Consumir el click posterior a un arrastre (true = ignorarlo). Lo usan las
   * tarjetas (no abrir el detalle) Y las columnas (no abrir "crear en hueco"):
   * el click de soltar cae en el ancestro común de agarre y suelta, que según
   * dónde sueltes puede ser la tarjeta, la columna o el contenedor.
   */
  function consumeClick(): boolean {
    if (Date.now() > suppressClickUntil.current) return false;
    suppressClickUntil.current = 0;
    return true;
  }

  return { drag, beginDrag, consumeClick };
}
