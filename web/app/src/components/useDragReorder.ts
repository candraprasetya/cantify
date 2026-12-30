import { useCallback, useEffect, useRef, useState } from 'react';

interface DragSnapshot {
  from: number;
  to: number;
  deltaY: number;
  itemHeight: number;
}

interface UseDragReorderOptions {
  count: number;
  onMove: (from: number, to: number) => void;
  /** Minimum pointer travel in px before drag engages, so clicks still fire. */
  threshold?: number;
}

const DRAG_THRESHOLD_PX = 5;
const EDGE_SCROLL_PX = 48;
const EDGE_SCROLL_STEP = 10;

/**
 * Computes the vertical translation for each row while [from] is being dragged
 * toward [to], so sibling rows smoothly part to preview the drop slot.
 */
export function rowDragOffset(index: number, drag: DragSnapshot | null): number {
  if (!drag) return 0;
  if (index === drag.from) return drag.deltaY;
  if (drag.from < drag.to && index > drag.from && index <= drag.to) return -drag.itemHeight;
  if (drag.from > drag.to && index >= drag.to && index < drag.from) return drag.itemHeight;
  return 0;
}

function findScrollParent(node: HTMLElement | null): HTMLElement | null {
  let cur = node?.parentElement ?? null;
  while (cur) {
    const style = getComputedStyle(cur);
    if (/(auto|scroll)/.test(style.overflowY) && cur.scrollHeight > cur.clientHeight) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

/**
 * Intuitive pointer-based vertical drag-to-reorder for playlists and Up Next.
 * Works across mouse, trackpad, and touch with smooth sibling displacement.
 */
export function useDragReorder({ count, onMove, threshold = DRAG_THRESHOLD_PX }: UseDragReorderOptions) {
  const rowRefs = useRef(new Map<number, HTMLElement>());
  const [drag, setDrag] = useState<DragSnapshot | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupRef.current?.(), []);

  const registerRow = useCallback(
    (index: number) => (node: HTMLElement | null) => {
      if (node) rowRefs.current.set(index, node);
      else rowRefs.current.delete(index);
    },
    [],
  );

  const startDrag = useCallback(
    (from: number, event: React.PointerEvent<HTMLElement>, immediate = false) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (count < 2) return;
      const startY = event.clientY;
      const originNode = rowRefs.current.get(from);
      if (!originNode) return;
      const originRect = originNode.getBoundingClientRect();
      const itemHeight = originRect.height || 54;
      const scrollEl = findScrollParent(originNode);
      const startScrollTop = scrollEl?.scrollTop ?? 0;

      // Capture geometry of every visible row at drag start.
      const centers: { index: number; midY: number }[] = [];
      for (let i = 0; i < count; i++) {
        const el = rowRefs.current.get(i);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        centers.push({ index: i, midY: r.top + r.height / 2 });
      }

      let active = immediate;
      let latestTo = from;

      const update = (clientY: number) => {
        const scrollDelta = (scrollEl?.scrollTop ?? 0) - startScrollTop;
        const rawDelta = clientY - startY;
        if (!active) {
          if (Math.abs(rawDelta) < threshold) return;
          active = true;
          document.body.style.userSelect = 'none';
          document.body.style.cursor = 'grabbing';
        }

        // Auto-scroll when dragging near the container edges.
        if (scrollEl) {
          const box = scrollEl.getBoundingClientRect();
          if (clientY < box.top + EDGE_SCROLL_PX) scrollEl.scrollTop -= EDGE_SCROLL_STEP;
          else if (clientY > box.bottom - EDGE_SCROLL_PX) scrollEl.scrollTop += EDGE_SCROLL_STEP;
        }

        const deltaY = rawDelta + scrollDelta;
        const draggedMid = originRect.top + originRect.height / 2 + rawDelta;

        let target = from;
        for (const c of centers) {
          const adjustedMid = c.midY - scrollDelta;
          if (c.index < from && draggedMid < adjustedMid) {
            target = Math.min(target, c.index);
          } else if (c.index > from && draggedMid > adjustedMid) {
            target = Math.max(target, c.index);
          }
        }
        latestTo = target;
        setDrag({ from, to: target, deltaY, itemHeight });
      };

      const finish = () => {
        cleanup();
        if (active && latestTo !== from) {
          onMove(from, latestTo);
        }
        setDrag(null);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (active) e.preventDefault();
        update(e.clientY);
      };
      const onPointerUp = () => finish();
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          cleanup();
          setDrag(null);
        }
      };

      const cleanup = () => {
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        cleanupRef.current = null;
      };

      cleanupRef.current?.();
      cleanupRef.current = cleanup;
      if (immediate) {
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
        setDrag({ from, to: from, deltaY: 0, itemHeight });
      }
      window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
    },
    [count, onMove, threshold],
  );

  const rowStyle = useCallback(
    (index: number): React.CSSProperties => {
      const offset = rowDragOffset(index, drag);
      const isDragged = drag?.from === index;
      return {
        transform: isDragged
          ? `translate3d(0, ${offset}px, 0) scale(1.015)`
          : offset !== 0
            ? `translate3d(0, ${offset}px, 0)`
            : undefined,
        position: isDragged ? 'relative' : undefined,
        zIndex: isDragged ? 20 : undefined,
        transition: isDragged ? 'box-shadow 150ms ease' : drag ? 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)' : undefined,
      };
    },
    [drag],
  );

  return {
    drag,
    isDragging: drag !== null,
    registerRow,
    startDrag,
    rowStyle,
  };
}
