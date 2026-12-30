import type { ID } from '@/src';
import { Polyline } from '@/src/elements/edges';
import { Circle } from '@/src/elements/nodes';
import { eventTargetOf, trackPointerOutsideCanvas } from '@/src/utils/event';
import { createGraphCanvas } from '@@/utils';
import { Document, Rect } from '@antv/g';

describe('event', () => {
  const node1 = new Circle({
    id: 'node-1',
  });

  const node2 = new Circle({ id: 'node-2' });

  const context: any = {
    element: {
      getElement(id: ID) {
        if (id === 'node-1') return node1;
        else return node2;
      },
    },
  };

  const edge = new Polyline({ style: { sourceNode: 'node-1', targetNode: 'node-2' }, context });

  it('eventTargetOf', () => {
    expect(eventTargetOf(node1)?.type).toEqual('node');
    expect(eventTargetOf(edge)?.type).toEqual('edge');
    expect(eventTargetOf(new Rect({ style: { width: 50, height: 50 } }))).toBeFalsy();
    expect(eventTargetOf(new Document())?.type).toBe('canvas');
  });
});

describe('trackPointerOutsideCanvas', () => {
  // jsdom has no PointerEvent, MouseEvent carries the coordinates and buttons the tracker reads.
  const pointer = (type: string, clientX: number, clientY: number, buttons = 1, pointerId?: number) => {
    const event = new MouseEvent(type, { clientX, clientY, buttons });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    return document.dispatchEvent(event);
  };

  // 500 x 500 in the tests, so positions beyond that are outside the canvas.
  let canvas: ReturnType<typeof createGraphCanvas>;
  let onMove: jest.Mock;
  let onEnd: jest.Mock;

  beforeAll(() => {
    canvas = createGraphCanvas();
  });

  afterAll(() => {
    canvas.destroy();
  });

  beforeEach(() => {
    onMove = jest.fn();
    onEnd = jest.fn();
  });

  it('reports the movements outside the canvas, since the previous pointer position', () => {
    const stop = trackPointerOutsideCanvas(canvas, { x: 100, y: 100 }, undefined, onMove, onEnd);

    // Inside the canvas the drag events still arrive.
    pointer('pointermove', 120, 110);
    expect(onMove).not.toHaveBeenCalled();

    pointer('pointermove', 600, 460);
    expect(onMove).toHaveBeenLastCalledWith(480, 350);

    stop();
    pointer('pointermove', 640, 460);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('skips the first movement of a drag that started without a position', () => {
    const stop = trackPointerOutsideCanvas(canvas, undefined, undefined, onMove, onEnd);

    pointer('pointermove', 600, 460);
    expect(onMove).not.toHaveBeenCalled();

    pointer('pointermove', 620, 460);
    expect(onMove).toHaveBeenLastCalledWith(20, 0);

    stop();
  });

  it('ends the drag once the pointer is released or cancelled', () => {
    trackPointerOutsideCanvas(canvas, { x: 480, y: 460 }, undefined, onMove, onEnd);
    pointer('pointerup', 600, 460, 0);
    pointer('pointermove', 620, 460);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();

    trackPointerOutsideCanvas(canvas, { x: 480, y: 460 }, undefined, onMove, onEnd);
    pointer('pointercancel', 600, 460, 0);
    expect(onEnd).toHaveBeenCalledTimes(2);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('ends the drag once the pointer moves with no button pressed', () => {
    trackPointerOutsideCanvas(canvas, { x: 480, y: 460 }, undefined, onMove, onEnd);

    pointer('pointermove', 600, 460, 0);
    pointer('pointermove', 620, 460);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('ignores the other pointers', () => {
    const stop = trackPointerOutsideCanvas(canvas, { x: 480, y: 460 }, 1, onMove, onEnd);

    pointer('pointermove', 600, 460, 1, 2);
    pointer('pointerup', 600, 460, 0, 2);
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();

    pointer('pointermove', 620, 460, 1, 1);
    expect(onMove).toHaveBeenLastCalledWith(140, 0);

    stop();
  });
});
