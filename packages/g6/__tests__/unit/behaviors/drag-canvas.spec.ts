import type { Graph } from '@/src';
import { CommonEvent } from '@/src';
import { behaviorDragCanvas } from '@@/demos';
import { createDemoGraph, createGraph, dispatchCanvasEvent, sleep } from '@@/utils';

// jsdom has no PointerEvent, and the pointer tracker only reads clientX, clientY and buttons.
const pointerEvent = (type: string, clientX: number, clientY: number, buttons = 1) =>
  document.dispatchEvent(new MouseEvent(type, { clientX, clientY, buttons }));

describe('behavior drag canvas', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorDragCanvas, { animation: false });
  });

  afterAll(() => {
    graph.destroy();
  });

  it('default status', () => {
    expect(graph.getBehaviors()).toEqual([
      'drag-canvas',
      {
        type: 'drag-canvas',
        key: 'drag-canvas',
        trigger: {
          up: ['ArrowUp'],
          down: ['ArrowDown'],
          right: ['ArrowRight'],
          left: ['ArrowLeft'],
        },
      },
    ]);
  });

  it('arrow up', () => {
    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowUp' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowUp' });

    expect(graph.getPosition()).toBeCloseTo([x, y - 10]);
  });

  it('arrow down', () => {
    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowDown' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowDown' });
    expect(graph.getPosition()).toBeCloseTo([x, y + 10]);
  });

  it('arrow left', () => {
    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowLeft' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowLeft' });
    expect(graph.getPosition()).toBeCloseTo([x - 10, y]);
  });

  it('arrow right', () => {
    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    expect(graph.getPosition()).toBeCloseTo([x + 10, y]);
  });

  it('drag', () => {
    const [x, y] = graph.getPosition();

    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { movement: { x: 10, y: 10 }, targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    expect(graph.getPosition()).toBeCloseTo([x + 10, y + 10]);
  });

  it('drag for mobile', () => {
    const [x, y] = graph.getPosition();

    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { dx: 10, dy: 10, targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    expect(graph.getPosition()).toBeCloseTo([x + 10, y + 10]);

    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { dx: -10, dy: -10, targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    expect(graph.getPosition()).toBeCloseTo([x, y]);
  });

  it('sensitivity', async () => {
    graph.updateBehavior({ key: 'drag-canvas', sensitivity: 20 });

    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    expect(graph.getPosition()).toBeCloseTo([x + 20, y]);

    await expect(graph).toMatchSnapshot(__filename);
  });

  it('use shortcut to drag in the x-axis direction', () => {
    graph.updateBehavior({ key: 'drag-canvas', direction: 'x' });

    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowDown' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowDown' });

    expect(graph.getPosition()).toBeCloseTo([x + 20, y]);
  });

  it('use shortcut to drag in the y-axis direction', () => {
    graph.updateBehavior({ key: 'drag-canvas', direction: 'y' });

    const [x, y] = graph.getPosition();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowDown' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowDown' });

    expect(graph.getPosition()).toBeCloseTo([x, y + 20]);
    graph.updateBehavior({ key: 'drag-canvas', direction: 'both' });
  });

  it('onFinish with key', async () => {
    const onFinish = jest.fn();
    graph.updateBehavior({ key: 'drag-canvas', onFinish });

    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });

    await sleep(500);
    expect(onFinish).toHaveBeenCalledTimes(1);

    onFinish.mockReset();

    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_DOWN, { key: 'ArrowRight' });
    graph.emit(CommonEvent.KEY_UP, { key: 'ArrowRight' });

    await sleep(500);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('onFinish with drag', async () => {
    const onFinish = jest.fn();
    graph.updateBehavior({ key: 'drag-canvas', trigger: 'drag', onFinish });

    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { movement: { x: 10, y: 10 }, targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('drag in the x-axis direction', () => {
    graph.setBehaviors([{ type: 'drag-canvas', key: 'drag-canvas', trigger: 'drag', direction: 'x' }]);

    const [x, y] = graph.getPosition();
    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { movement: { x: 10, y: 10 }, targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    expect(graph.getPosition()).toBeCloseTo([x + 10, y]);
  });

  it('drag in the y-axis direction', () => {
    graph.updateBehavior({ key: 'drag-canvas', trigger: 'drag', direction: 'y' });

    const [x, y] = graph.getPosition();
    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { movement: { x: 10, y: 10 }, targetType: 'canvas' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    expect(graph.getPosition()).toBeCloseTo([x, y + 10]);
  });

  it('trigger on element', async () => {
    const graph = createGraph({
      data: {
        nodes: [{ id: 'node-1', style: { x: 100, y: 100 } }],
      },
      node: {
        style: {
          size: 20,
        },
      },
      behaviors: [{ type: 'drag-canvas', enable: true }],
    });

    await graph.draw();

    await expect(graph).toMatchSnapshot(__filename, 'drag-on-element-default');

    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'node' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { movement: { x: -50, y: -50 }, targetType: 'node' });
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    await expect(graph).toMatchSnapshot(__filename, 'drag-on-element');
  });

  it('range', () => {
    graph.updateBehavior({ key: 'drag-canvas', trigger: 'drag', direction: 'both', range: 0.5 });

    const emitDragEvent = (dx: number, dy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas' });
        dispatchCanvasEvent(graph, CommonEvent.DRAG, { movement: { x: dx, y: dy }, targetType: 'canvas' });
        dispatchCanvasEvent(graph, CommonEvent.DRAG_END);
      }
    };

    const [canvasWidth, canvasHeight] = graph.getCanvas().getSize();
    emitDragEvent(10, 0, 60);
    expect(graph.getPosition()[0]).toBeCloseTo(canvasWidth / 2);
    emitDragEvent(-10, 0, 60);
    expect(graph.getPosition()[0]).toBeCloseTo(-canvasWidth / 2);
    emitDragEvent(0, -10, 60);
    expect(graph.getPosition()[0]).toBeCloseTo(-canvasHeight / 2);
  });

  it('keeps dragging after the pointer leaves the canvas', () => {
    // setBehaviors keeps the options of a behavior it already has, so restore the full range.
    graph.setBehaviors([{ type: 'drag-canvas', range: Infinity }]);
    const [x, y] = graph.getPosition();

    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas', client: { x: 100, y: 100 } });
    // Inside the canvas the drag event moves the canvas, the tracker must not move it again.
    dispatchCanvasEvent(graph, CommonEvent.DRAG, { dx: 20, dy: 10, targetType: 'canvas' });
    pointerEvent('pointermove', 120, 110);
    expect(graph.getPosition()).toBeCloseTo([x + 20, y + 10]);
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);

    // A drag that leaves the canvas right away is measured from where it started.
    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas', client: { x: 480, y: 460 } });
    pointerEvent('pointermove', 600, 460);
    expect(graph.getPosition()).toBeCloseTo([x + 140, y + 10]);

    // After the drag ends the tracker is gone.
    dispatchCanvasEvent(graph, CommonEvent.DRAG_END);
    pointerEvent('pointermove', 640, 460);
    expect(graph.getPosition()).toBeCloseTo([x + 140, y + 10]);

    // A release that G never reports as a dragend still ends the drag.
    dispatchCanvasEvent(graph, CommonEvent.DRAG_START, { targetType: 'canvas', client: { x: 480, y: 460 } });
    pointerEvent('pointerup', 600, 460, 0);
    expect(graph.getCanvas().getConfig().cursor).toBe('default');
    pointerEvent('pointermove', 640, 460);
    expect(graph.getPosition()).toBeCloseTo([x + 140, y + 10]);
  });
});
