import { CanvasEvent, ComboEvent, Graph, NodeEvent } from '@/src';
import { behaviorExpandCollapseCombo } from '@@/demos';
import { createDemoGraph, createGraphCanvas } from '@@/utils';

describe('behavior drag combo', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorExpandCollapseCombo, { animation: false });
  });

  afterAll(() => {
    graph.destroy();
  });

  it('default status', async () => {
    graph.setBehaviors([{ type: 'drag-element', dropEffect: 'link' }]);
    graph.expandElement('combo-1');
    await expect(graph).toMatchSnapshot(__filename);
  });

  it('drag node out', async () => {
    // drag node-2 to combo-2
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-2' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 80, dy: 60 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-2-before-drop-out');
    graph.emit(ComboEvent.DROP, { target: { id: 'combo-2' } });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-2-after-drop-out');

    // drag node-1 to canvas
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: -70, dy: -70 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-1-before-drop-out');
    graph.emit(CanvasEvent.DROP, { target: {} });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-1-after-drop-out');
  });

  it('drag node into', async () => {
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 250, dy: 250 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-1-before-drop-into');
    graph.emit(ComboEvent.DROP, { target: { id: 'combo-2' } });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-1-after-drop-into');
  });

  it('drag node move', async () => {
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 100, dy: 100 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-1-before-drop-move');
    graph.emit(ComboEvent.DROP, { target: { id: 'combo-2' } });
    await expect(graph).toMatchSnapshot(__filename, 'drag-node-1-after-drop-move');
  });

  it('drag combo move', async () => {
    graph.emit(ComboEvent.DRAG_START, { target: { id: 'combo-1' }, targetType: 'combo' });
    graph.emit(ComboEvent.DRAG, { dx: 100, dy: 100 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-1-before-drop-move');
    graph.emit(ComboEvent.DROP, { target: { id: 'combo-2' } });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-1-after-drop-move');
  });

  it('drag combo out', async () => {
    graph.emit(ComboEvent.DRAG_START, { target: { id: 'combo-1' }, targetType: 'combo' });
    graph.emit(ComboEvent.DRAG, { dx: -250, dy: -250 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-1-before-drop-out');
    graph.emit(CanvasEvent.DROP, { target: {} });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-1-after-drop-out');
  });

  it('drag combo into', async () => {
    graph.emit(ComboEvent.DRAG_START, { target: { id: 'combo-2' }, targetType: 'combo' });
    graph.emit(ComboEvent.DRAG, { dx: -200, dy: -200 });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-2-before-drop-into');
    graph.emit(ComboEvent.DROP, { target: { id: 'combo-1' } });
    await expect(graph).toMatchSnapshot(__filename, 'drag-combo-2-after-drop-into');
  });
});

describe('drop effect per element', () => {
  it.each([false, true])('only reparents selected nodes that return link (shadow: %s)', async (shadow) => {
    const dropEffect = jest.fn((id: string) => (id === 'a' ? 'link' : id === 'b' ? 'move' : 'none'));
    const graph = new Graph({
      animation: false,
      container: createGraphCanvas(document.getElementById('container')),
      data: {
        nodes: ['a', 'b', 'c'].map((id, i) => ({
          id,
          combo: 'from',
          states: ['selected'],
          style: { x: 50 + i * 50, y: 50 },
        })),
        combos: [{ id: 'from' }, { id: 'to', style: { x: 300, y: 50 } }],
      },
      behaviors: [{ type: 'drag-element', shadow, dropEffect }],
    });

    try {
      await graph.draw();
      graph.emit(NodeEvent.DRAG_START, { target: { id: 'b' }, targetType: 'node' });
      graph.emit(NodeEvent.DRAG, { dx: 200, dy: 0 });
      graph.emit(ComboEvent.DROP, { target: { id: 'to' } });
      graph.emit(NodeEvent.DRAG_END);

      expect(graph.getNodeData('a').combo).toBe('to');
      expect(graph.getNodeData('b').combo).toBe('from');
      expect(graph.getNodeData('c').combo).toBe('from');
      expect(graph.getElementPosition('b')[0]).toBe(300);
      expect(graph.getElementPosition('c')[0]).toBe(350);
      expect(dropEffect).toHaveBeenCalledTimes(3);

      graph.emit(NodeEvent.DRAG_START, { target: { id: 'a' }, targetType: 'node' });
      graph.emit(CanvasEvent.DROP, { target: {} });
      graph.emit(NodeEvent.DRAG_END);
      expect(graph.getNodeData('a').combo).toBeUndefined();
      expect(graph.getNodeData('b').combo).toBe('from');
      expect(dropEffect).toHaveBeenCalledTimes(6);
    } finally {
      graph.destroy();
    }
  });

  it('only updates the parents of nodes that return move', async () => {
    const graph = new Graph({
      animation: false,
      container: createGraphCanvas(document.getElementById('container')),
      data: {
        nodes: [
          { id: 'a', combo: 'left', states: ['selected'], style: { x: 50, y: 50 } },
          { id: 'b', combo: 'right', states: ['selected'], style: { x: 250, y: 50 } },
        ],
        combos: [{ id: 'left' }, { id: 'right' }],
      },
      behaviors: [{ type: 'drag-element', dropEffect: (id: string) => (id === 'a' ? 'move' : 'none') }],
    });
    try {
      await graph.draw();
      const left = graph.getElementRenderBounds('left').center[0];
      const right = graph.getElementRenderBounds('right').center[0];
      graph.emit(NodeEvent.DRAG_START, { target: { id: 'a' }, targetType: 'node' });
      graph.emit(NodeEvent.DRAG, { dx: 50, dy: 0 });
      graph.emit(CanvasEvent.DROP, { target: {} });
      graph.emit(NodeEvent.DRAG_END);

      expect(graph.getElementRenderBounds('left').center[0]).toBe(left + 50);
      expect(graph.getElementRenderBounds('right').center[0]).toBe(right);
      expect(graph.getNodeData('a').combo).toBe('left');
      expect(graph.getNodeData('b').combo).toBe('right');
    } finally {
      graph.destroy();
    }
  });
});
