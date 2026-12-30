import type { Graph } from '@/src';
import { ComboEvent, CommonEvent, NodeEvent } from '@/src';
import { behaviorDragNode } from '@@/demos';
import { createDemoGraph } from '@@/utils';

// jsdom has no PointerEvent, and the pointer tracker only reads clientX, clientY and buttons.
const pointerEvent = (type: string, clientX: number, clientY: number, buttons = 1) =>
  document.dispatchEvent(new MouseEvent(type, { clientX, clientY, buttons }));

describe('behavior drag element', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorDragNode, { animation: false });
  });

  afterAll(() => {
    graph.destroy();
  });

  it('pointer cursor', () => {
    graph.emit(NodeEvent.POINTER_ENTER, {
      target: { id: 'node-4' },
      targetType: 'node',
      type: CommonEvent.POINTER_ENTER,
    });
    expect(graph.getCanvas().getConfig().cursor).toBe('grab');

    graph.emit(NodeEvent.POINTER_LEAVE, {
      target: { id: 'node-4' },
      targetType: 'node',
      type: CommonEvent.POINTER_LEAVE,
    });
    expect(graph.getCanvas().getConfig().cursor).toBe('default');
  });

  it('default status', async () => {
    await expect(graph).toMatchSnapshot(__filename);

    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-4' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 20, dy: 20 });
    expect(graph.getCanvas().getConfig().cursor).toBe('grabbing');
    graph.emit(NodeEvent.DRAG_END);

    await expect(graph).toMatchSnapshot(__filename, 'after-drag');
  });

  it('hide edges', async () => {
    graph.setBehaviors([{ type: 'drag-element', hideEdge: 'both' }]);
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-4' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 20, dy: 20 });
    await expect(graph).toMatchSnapshot(__filename, 'hideEdge-both');
    graph.emit(NodeEvent.DRAG_END);

    graph.setBehaviors([{ type: 'drag-element', hideEdge: 'in' }]);
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-3' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 0, dy: 20 });
    await expect(graph).toMatchSnapshot(__filename, 'hideEdge-in');
    graph.emit(NodeEvent.DRAG_END);

    graph.setBehaviors([{ type: 'drag-element', hideEdge: 'out' }]);
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-3' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 0, dy: 20 });
    await expect(graph).toMatchSnapshot(__filename, 'hideEdge-out');
    graph.emit(NodeEvent.DRAG_END);
  });

  it('drag node shadow', async () => {
    graph.setBehaviors([{ type: 'drag-element', shadow: true, shadowStroke: 'red', shadowStrokeOpacity: 1 }]);
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-4' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 20, dy: 20 });
    await expect(graph).toMatchSnapshot(__filename, 'shadow');
    graph.emit(NodeEvent.DRAG_END);
    await expect(graph).toMatchSnapshot(__filename, 'shadow-after-drag');
  });

  it('drag combo', async () => {
    graph.setBehaviors(['drag-element']);
    graph.emit(ComboEvent.DRAG_START, { target: { id: 'combo-1' }, targetType: 'combo' });
    graph.emit(ComboEvent.DRAG, { dx: 20, dy: 20 });
    graph.emit(ComboEvent.DRAG_END);
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo');
  });

  it('drag combo shadow', async () => {
    graph.setBehaviors([{ type: 'drag-element', shadow: true, shadowStroke: 'red', shadowStrokeOpacity: 1 }]);
    graph.emit(ComboEvent.DRAG_START, { target: { id: 'combo-1' }, targetType: 'combo' });
    graph.emit(ComboEvent.DRAG, { dx: 20, dy: 20 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-shadow');
    graph.emit(ComboEvent.DRAG_END);
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-shadow-after-drag');
  });

  it('keeps dragging after the pointer leaves the canvas', () => {
    // setBehaviors keeps the options of a behavior it already has, so switch off what the previous tests turned on.
    graph.setBehaviors([{ type: 'drag-element', shadow: false, hideEdge: 'none' }]);
    const position = () => graph.getElementPosition('node-4');
    const [x, y] = position();
    const target = { id: 'node-4' };

    graph.emit(NodeEvent.DRAG_START, { target, targetType: 'node', client: { x: 100, y: 100 } });
    // Inside the canvas the drag event moves the node, the tracker must not move it again.
    graph.emit(NodeEvent.DRAG, { target, dx: 20, dy: 10 });
    pointerEvent('pointermove', 120, 110);
    expect(position()).toBeCloseTo([x + 20, y + 10, 0]);
    graph.emit(NodeEvent.DRAG_END);

    // A drag that leaves the canvas right away is measured from where it started.
    graph.emit(NodeEvent.DRAG_START, { target, targetType: 'node', client: { x: 480, y: 460 } });
    pointerEvent('pointermove', 600, 460);
    expect(position()).toBeCloseTo([x + 140, y + 10, 0]);

    // After the drag ends the tracker is gone.
    graph.emit(NodeEvent.DRAG_END);
    pointerEvent('pointermove', 640, 460);
    expect(position()).toBeCloseTo([x + 140, y + 10, 0]);

    // A release that G never reports as a dragend still ends the drag.
    graph.emit(NodeEvent.DRAG_START, { target, targetType: 'node', client: { x: 480, y: 460 } });
    pointerEvent('pointerup', 600, 460, 0);
    expect(graph.getCanvas().getConfig().cursor).toBe('grab');
    pointerEvent('pointermove', 640, 460);
    expect(position()).toBeCloseTo([x + 140, y + 10, 0]);
  });
});
