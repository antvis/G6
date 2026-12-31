import type { Graph } from '@/src';
import { CommonEvent } from '@/src';
import { ScrollCanvasOptions } from '@/src/behaviors';
import { behaviorScrollCanvas } from '@@/demos';
import { createDemoGraph, createGraph } from '@@/utils';

describe('behavior scroll canvas', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorScrollCanvas, { animation: false });
  });

  function setBehavior(options?: Partial<ScrollCanvasOptions>) {
    graph.setBehaviors((behaviors) =>
      behaviors.map((behavior) => {
        if (typeof behavior === 'object' && behavior.type === 'scroll-canvas') {
          return { ...behavior, ...options };
        }
        return behavior;
      }),
    );
  }

  it('default status', () => {
    expect(graph.getBehaviors()).toEqual([
      {
        key: 'scroll-canvas',
        type: 'scroll-canvas',
      },
    ]);
  });

  function emitWheelEvent(options?: { deltaX: number; deltaY: number }) {
    const dom = graph.getCanvas().getContextService().getDomElement();
    dom?.dispatchEvent(new WheelEvent(CommonEvent.WHEEL, options));
  }

  it('scroll', async () => {
    const [x, y] = graph.getPosition();
    emitWheelEvent({ deltaX: -10, deltaY: -10 });
    expect(graph.getPosition()).toBeCloseTo([x + 10, y + 10]);

    await expect(graph).toMatchSnapshot(__filename);
  });

  it('direction', async () => {
    setBehavior({ direction: 'x' });
    let [x, y] = graph.getPosition();
    emitWheelEvent({ deltaX: -10, deltaY: -10 });
    expect(graph.getPosition()).toBeCloseTo([x + 10, y]);

    setBehavior({ direction: 'y' });
    [x, y] = graph.getPosition();
    emitWheelEvent({ deltaX: -10, deltaY: -10 });
    expect(graph.getPosition()).toBeCloseTo([x, y + 10]);

    setBehavior({ direction: undefined });
  });

  it('sensitivity', () => {
    const sensitivity = 5;
    setBehavior({ sensitivity });
    const [x, y] = graph.getPosition();
    const deltaX = -10,
      deltaY = -10;
    emitWheelEvent({ deltaX, deltaY });
    expect(graph.getPosition()).toBeCloseTo([x + Math.abs(deltaX * sensitivity), y + Math.abs(deltaY * sensitivity)]);
  });

  const shortcutScrollCanvasOptions: ScrollCanvasOptions = {
    key: 'shortcut-scroll-canvas',
    type: 'scroll-canvas',
    trigger: {
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      right: ['ArrowRight'],
      left: ['ArrowLeft'],
    },
  };

  it('custom trigger', () => {
    graph.setBehaviors((behavior) => [...behavior, shortcutScrollCanvasOptions]);

    let [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowUp' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowUp' });
    expect(graph.getPosition()).toBeCloseTo([x, y - 10]);

    [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowDown' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowDown' });
    expect(graph.getPosition()).toBeCloseTo([x, y + 10]);

    [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowLeft' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowLeft' });
    expect(graph.getPosition()).toBeCloseTo([x - 10, y]);

    [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    expect(graph.getPosition()).toBeCloseTo([x + 10, y]);
  });

  it('range', () => {
    graph.setBehaviors((behavior) => [...behavior, { ...shortcutScrollCanvasOptions, range: 0.5 }]);

    const emitArrow = (key: 'ArrowRight' | 'ArrowLeft' | 'ArrowUp' | 'ArrowDown', count: number) => {
      for (let i = 0; i < count; i++) {
        graph.emit(CommonEvent.KEY_DOWN, { key });
        graph.emit(CommonEvent.KEY_UP, { key });
      }
    };

    const [canvasWidth, canvasHeight] = graph.getCanvas().getSize();
    emitArrow('ArrowRight', 50);
    expect(graph.getPosition()[0]).toBeCloseTo(canvasWidth / 2);
    emitArrow('ArrowLeft', 50);
    expect(graph.getPosition()[0]).toBeCloseTo(-canvasWidth / 2);
    emitArrow('ArrowUp', 50);
    expect(graph.getPosition()[1]).toBeCloseTo(-canvasHeight / 2);
  });

  it('destroy', () => {
    graph.destroy();
  });
});

describe('scroll canvas wheel range', () => {
  let graph: Graph;

  beforeEach(async () => {
    graph = createGraph({ behaviors: [{ type: 'scroll-canvas', key: 'scroll', range: [0, 0, 1, 0] }] });
    await graph.render();
  });

  afterEach(() => graph.destroy());

  function wheel(deltaY: number, deltaX = 0) {
    const dom = graph.getCanvas().getContextService().getDomElement();
    dom?.dispatchEvent(new WheelEvent(CommonEvent.WHEEL, { deltaX, deltaY }));
  }

  it.each([0.5, 1, 2])('reaches both edges with uneven steps at zoom %s', async (zoom) => {
    const [width, height] = graph.getSize();
    const center: [number, number] = [width / 2, height / 2];
    await graph.zoomTo(zoom, false, center);

    wheel(17);
    expect(graph.getCanvasByViewport(center)[1]).toBeCloseTo(center[1] + 17 / zoom);
    wheel(-100);
    expect(graph.getCanvasByViewport(center)[1]).toBeCloseTo(center[1]);
    wheel(height * zoom + 17);
    expect(graph.getCanvasByViewport(center)[1]).toBeCloseTo(center[1] + height);
  });

  it('clamps only the overflowing axis after applying sensitivity', () => {
    graph.updateBehavior({ key: 'scroll', sensitivity: 1.8, range: [0.5, 2, 0.5, 2] });
    wheel(120, 10);
    wheel(120, 10);
    expect(graph.getPosition()).toBeCloseTo([-36, -graph.getSize()[1] / 2]);
  });

  it('allows a gradual return from outside the range without snapping either axis', async () => {
    await graph.translateBy([20, 10], false);
    wheel(-10);
    expect(graph.getPosition()).toBeCloseTo([20, 10]);
    wheel(4);
    expect(graph.getPosition()).toBeCloseTo([20, 6]);
  });
});
