import { CommonEvent, Graph, NodeEvent } from '@/src';
import { getLayoutProperty } from '@/src/utils/layout';
import { createGraphCanvas } from '@@/utils';

describe('drag-element-force', () => {
  let graph: Graph;
  const onFinish = jest.fn();
  const start = () => graph.emit(NodeEvent.DRAG_START, { target: { id: 'a' }, targetType: 'node' });

  beforeEach(async () => {
    onFinish.mockClear();
    graph = new Graph({
      animation: false,
      container: createGraphCanvas(document.getElementById('container')),
      data: {
        nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
        edges: [
          { id: 'ab', source: 'a', target: 'b', style: { labelText: 'AB', labelVisibility: 'hidden' } },
          { id: 'bc', source: 'b', target: 'c' },
        ],
      },
      layout: { type: 'd3-force' },
      behaviors: [{ type: 'drag-element-force', key: 'force', hideEdge: 'all', onFinish }],
    });
    await graph.render();
  });

  afterEach(() => graph.destroy());

  it.each(['release', 'fixed', 'canvas', 'disable', 'remove'])('finishes an active drag on %s', async (reason) => {
    const fixed = reason === 'fixed';
    if (fixed) graph.updateBehavior({ key: 'force', fixed: true });
    await graph.hideElement('bc', false);
    const layout = graph['context'].layout!.getLayoutInstance()[0];
    const simulation = getLayoutProperty(layout, 'simulation');

    start();
    graph.emit(NodeEvent.DRAG, { dx: 15, dy: 12 });
    expect(graph.getElementVisibility('ab')).toBe('hidden');
    expect(simulation.alphaTarget()).toBeGreaterThan(0);

    if (reason === 'disable') graph.updateBehavior({ key: 'force', enable: false });
    else if (reason === 'remove') graph.setBehaviors([]);
    else if (reason === 'canvas') graph.emit(CommonEvent.DRAG_END, { targetType: 'canvas' });
    else graph.emit(NodeEvent.DRAG_END);

    expect(simulation.alphaTarget()).toBe(0);
    expect(simulation.nodes()[0].fx != null).toBe(fixed);
    expect(graph.getElementVisibility('ab')).toBe('visible');
    expect(graph.getElementVisibility('bc')).toBe('hidden');
    graph.emit(CommonEvent.DRAG_END);
    const cancelled = reason === 'disable' || reason === 'remove';
    expect(onFinish).toHaveBeenCalledTimes(cancelled ? 0 : 1);
    if (!cancelled) expect(onFinish).toHaveBeenCalledWith(['a']);
  });

  it('keeps temporary hiding out of the graph data and preserves a hidden label', () => {
    const edge = graph['context'].element!.getElement('ab')!;
    const label = edge.getShape('label');
    expect(label.isVisible()).toBe(false);
    start();
    expect(graph.getEdgeData('ab').style?.visibility).toBeUndefined();
    graph.emit(NodeEvent.DRAG_END);
    expect(label.isVisible()).toBe(false);
  });

  it('keeps explicitly visible edges hidden across redraws until release', async () => {
    await graph.showElement('bc', false);
    start();
    graph.updateEdgeData([{ id: 'bc', style: { lineWidth: 3 } }]);
    await graph.draw();
    expect(graph.getElementVisibility('bc')).toBe('hidden');
    graph.emit(NodeEvent.DRAG_END);
    expect(graph.getElementVisibility('bc')).toBe('visible');
    expect(graph.getEdgeData('bc').style?.lineWidth).toBe(3);
  });

  it('honors an edge hidden during a drag', async () => {
    start();
    await graph.hideElement('bc', false);
    graph.emit(NodeEvent.DRAG_END);
    expect(graph.getElementVisibility('bc')).toBe('hidden');
    expect(graph.getElementVisibility('ab')).toBe('visible');
  });

  it('keeps label changes made during a drag without another layout tick', async () => {
    graph.updateEdgeData([{ id: 'bc', style: { labelText: 'BC' } }]);
    await graph.draw();
    start();
    graph.stopLayout();
    graph.updateEdgeData([{ id: 'bc', style: { labelVisibility: 'hidden' } }]);
    await graph.draw();
    graph.emit(NodeEvent.DRAG_END);
    const edge = graph['context'].element!.getElement('bc')!;
    expect(graph.getElementVisibility('bc')).toBe('visible');
    expect(edge.getShape('label').isVisible()).toBe(false);
  });

  it('skips edges removed while dragging', async () => {
    start();
    graph.stopLayout();
    graph.removeEdgeData(['bc']);
    await graph.draw();
    graph.emit(NodeEvent.DRAG_END);
    expect(graph.getElementVisibility('ab')).toBe('visible');
    expect(graph.hasEdge('bc')).toBe(false);
  });

  it('resets the cursor when leaving a dragged node', () => {
    graph.emit(NodeEvent.POINTER_ENTER, { type: CommonEvent.POINTER_ENTER });
    start();
    graph.emit(NodeEvent.POINTER_LEAVE, { type: CommonEvent.POINTER_LEAVE });
    graph.emit(NodeEvent.DRAG_END);
    expect(graph.getCanvas().getConfig().cursor).toBe('default');
  });
});
