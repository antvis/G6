import { CommonEvent, Graph, GraphEvent, NodeEvent } from '@/src';
import { positionOf } from '@/src/utils/position';
import { createGraphCanvas } from '@@/utils';

describe('behavior drag element bug', () => {
  it('drag on non-default zoom', async () => {
    const graph = new Graph({
      animation: false,
      container: createGraphCanvas(document.getElementById('container')),
      data: {
        nodes: [{ id: 'node-1', style: { x: 100, y: 100 } }],
      },
      behaviors: ['drag-element'],
    });

    await graph.draw();

    expect(graph.getZoom()).toBe(1);
    expect(positionOf(graph.getNodeData('node-1'))).toEqual([100, 100, 0]);

    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 20, dy: 20 });
    graph.emit(NodeEvent.DRAG_END);
    expect(positionOf(graph.getNodeData('node-1'))).toEqual([120, 120, 0]);

    graph.zoomTo(2);
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 20, dy: 20 });
    graph.emit(NodeEvent.DRAG_END);
    expect(positionOf(graph.getNodeData('node-1'))).toEqual([130, 130, 0]);

    graph.zoomTo(0.5);
    graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
    graph.emit(NodeEvent.DRAG, { dx: 20, dy: 20 });
    graph.emit(NodeEvent.DRAG_END);
    expect(positionOf(graph.getNodeData('node-1'))).toEqual([170, 170, 0]);

    graph.destroy();
  });

  it.each(['drag end on the canvas', 'disable', 'remove'])('clears an active drag on %s', async (reason) => {
    const onFinish = jest.fn();
    const graph = new Graph({
      animation: false,
      container: createGraphCanvas(document.getElementById('container')),
      data: {
        nodes: [{ id: 'node-1', style: { x: 100, y: 100 } }],
      },
      behaviors: [{ type: 'drag-element', key: 'drag-element', onFinish }],
    });
    const batchEnd = jest.fn();
    graph.on(GraphEvent.BATCH_END, batchEnd);

    try {
      await graph.draw();
      graph.emit(NodeEvent.DRAG_START, { target: { id: 'node-1' }, targetType: 'node' });
      graph.emit(NodeEvent.DRAG, { dx: 20, dy: 0 });

      if (reason === 'disable') graph.updateBehavior({ key: 'drag-element', enable: false });
      else if (reason === 'remove') graph.setBehaviors([]);
      else graph.emit(CommonEvent.DRAG_END, { targetType: 'canvas' });

      expect(batchEnd).toHaveBeenCalledTimes(1);
      expect(onFinish).toHaveBeenCalledTimes(reason === 'drag end on the canvas' ? 1 : 0);

      graph.emit(NodeEvent.DRAG, { dx: 10, dy: 0 });
      graph.emit(NodeEvent.DRAG_END);
      expect(positionOf(graph.getNodeData('node-1'))).toEqual([120, 100, 0]);
      expect(batchEnd).toHaveBeenCalledTimes(1);
    } finally {
      graph.destroy();
    }
  });
});
