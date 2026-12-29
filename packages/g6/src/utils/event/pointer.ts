import type { Canvas } from '../../runtime/canvas';
import type { PointObject } from '../../types';

/**
 * <zh/> 拖拽过程中，跟踪画布外的原生指针移动
 *
 * <en/> Track native pointer movements outside the canvas while dragging
 * @remarks
 * <zh/> G 不会为画布外的指针位置派发事件，因此由 drag 事件驱动的拖拽在指针离开画布后就会停下。这里在 document 上监听原生 pointermove：画布内的移动仍由 drag 事件处理，只将画布外的移动回调出去，位移为相对上一次指针位置的变化（客户端坐标）。
 *
 * <en/> G dispatches no event for pointer positions outside the canvas, so a drag driven by drag events stops once the pointer leaves it. This listens to native pointermove on the document: movements inside the canvas are still handled by drag events, and only movements outside it are reported, as the offset since the previous pointer position, in client coordinates.
 * @param canvas - <zh/> 画布 | <en/> Canvas
 * @param start - <zh/> 拖拽开始时的指针位置（客户端坐标） | <en/> Pointer position, in client coordinates, when the drag started
 * @param onMove - <zh/> 画布外移动的回调，参数为相对上一次指针位置的位移 | <en/> Callback for a movement outside the canvas, with the offset since the previous pointer position
 * @returns <zh/> 停止跟踪的函数 | <en/> Function that stops tracking
 */
export function trackPointerOutsideCanvas(
  canvas: Canvas,
  start: PointObject | undefined,
  onMove: (dx: number, dy: number) => void,
): () => void {
  // NaN until a position is known, so that a drag started without one skips its first movement.
  let lastX = start?.x ?? NaN;
  let lastY = start?.y ?? NaN;

  const onPointerMove = (event: PointerEvent) => {
    // A second finger is not the one that started the drag.
    if (event.isPrimary === false) return;

    const { clientX, clientY } = event;
    const dx = clientX - lastX;
    const dy = clientY - lastY;
    lastX = clientX;
    lastY = clientY;

    const [x, y] = canvas.getViewportByClient([clientX, clientY]);
    const [width, height] = canvas.getSize();
    // Same boundary as G's hit testing: inside it, drag events still arrive.
    const inside = x >= 0 && y >= 0 && x <= width && y <= height;
    if (inside || !Number.isFinite(dx) || !Number.isFinite(dy) || (!dx && !dy)) return;

    onMove(dx, dy);
  };

  document.addEventListener('pointermove', onPointerMove, true);
  return () => document.removeEventListener('pointermove', onPointerMove, true);
}
