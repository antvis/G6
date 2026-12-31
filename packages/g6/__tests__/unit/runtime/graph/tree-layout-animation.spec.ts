import type { Graph, GraphData, NodeData } from '@/src';
import { BaseShape, idOf, treeToGraphData } from '@/src';
import { positionOf } from '@/src/utils/position';
import { createGraph } from '@@/utils';

type Positions = Record<string, number[]>;

const createTreeGraph = (preLayout = true, styles: Record<string, NodeData['style']> = {}) => {
  const data: GraphData = treeToGraphData({
    id: 'root',
    children: [{ id: 'a', children: [{ id: 'a-1' }, { id: 'a-2' }] }, { id: 'b' }],
  });
  data.nodes!.forEach((node) => (node.style = styles[idOf(node)]));

  return createGraph({
    animation: { duration: 20 },
    data,
    layout: { type: 'compact-box', direction: 'LR', preLayout },
  });
};

const getPositions = (graph: Graph): Positions =>
  Object.fromEntries(graph.getNodeData().map((datum) => [idOf(datum), [...positionOf(datum)].slice(0, 2)]));

/**
 * Run the operation and collect the position from which each moved node was animated
 */
const getOrigins = async (graph: Graph, operation: () => Promise<void>): Promise<Positions> => {
  const origins: Positions = {};
  const animate = BaseShape.prototype.animate;
  const spy = jest.spyOn(BaseShape.prototype, 'animate').mockImplementation(function (this: any, keyframes, options) {
    const [from, to] = keyframes;
    // attributes that do not change are omitted from the keyframes
    if (graph.hasNode(this.id) && ('x' in from || 'y' in from)) {
      const { x, y } = { ...this.attributes, ...from };
      if (x !== (to.x ?? x) || y !== (to.y ?? y)) origins[this.id] = [x, y];
    }
    return animate.call(this, keyframes, options);
  });
  await operation();
  spy.mockRestore();
  return origins;
};

describe('tree layout animation', () => {
  it('unfolds the tree from the root on the first render', async () => {
    const graph = createTreeGraph(false);
    const origins = await getOrigins(graph, () => graph.render());
    const { root } = getPositions(graph);

    expect(origins).toEqual({ a: root, 'a-1': root, 'a-2': root, b: root });
    graph.destroy();
  });

  it('starts added nodes from their parent and keeps the others in place', async () => {
    const graph = createTreeGraph();
    await graph.render();
    const before = getPositions(graph);

    graph.addChildrenData('b', [{ id: 'b-1' }, { id: 'b-2' }]);
    graph.addChildrenData('b-1', [{ id: 'b-1-1' }]);
    const origins = await getOrigins(graph, () => graph.render());

    expect(origins).toMatchObject({ 'b-1': before.b, 'b-2': before.b, 'b-1-1': before.b });
    Object.entries(origins).forEach(([id, origin]) => {
      expect(origin).toEqual(before[id] || before.b);
    });
    expect(getPositions(graph)['b-1']).not.toEqual(before.b);
    graph.destroy();
  });

  it('moves the remaining nodes from where they are after a removal', async () => {
    const graph = createTreeGraph();
    await graph.render();
    const before = getPositions(graph);

    graph.updateNodeData([{ id: 'a', children: ['a-1'] }]);
    graph.removeNodeData(['a-2']);
    const origins = await getOrigins(graph, () => graph.render());

    expect(Object.keys(origins).length).toBeGreaterThan(0);
    Object.entries(origins).forEach(([id, origin]) => expect(origin).toEqual(before[id]));
    graph.destroy();
  });

  it('does not move anything when the layout is repeated', async () => {
    const graph = createTreeGraph();
    await graph.render();

    expect(await getOrigins(graph, () => graph.layout())).toEqual({});
    graph.destroy();
  });

  it('returns a dragged node from where it was dropped', async () => {
    const graph = createTreeGraph();
    await graph.render();
    await graph.translateElementTo('a-1', [400, 400], false);

    expect(await getOrigins(graph, () => graph.layout())).toEqual({ 'a-1': [400, 400] });
    graph.destroy();
  });

  it('starts a new root from its own place', async () => {
    const graph = createTreeGraph();
    await graph.render();
    const before = getPositions(graph);

    graph.addData({
      nodes: [{ id: 'top', children: ['root'] }],
      edges: [{ source: 'top', target: 'root' }],
    });
    const origins = await getOrigins(graph, () => graph.render());

    expect(origins).not.toHaveProperty('top');
    expect(origins.root).toEqual(before.root);
    graph.destroy();
  });

  it('starts from the positions given in the data', async () => {
    const graph = createTreeGraph(false, { a: { x: 100, y: 200 } });
    const origins = await getOrigins(graph, () => graph.render());
    const { root } = getPositions(graph);

    expect(origins).toEqual({ a: [100, 200], 'a-1': [100, 200], 'a-2': [100, 200], b: root });
    graph.destroy();
  });

  it('ignores incomplete positions given in the data', async () => {
    const graph = createTreeGraph(false, { a: { z: 1 }, b: { x: 100 } });
    const origins = await getOrigins(graph, () => graph.render());
    const { root } = getPositions(graph);

    expect(origins).toEqual({ a: root, 'a-1': root, 'a-2': root, b: root });
    graph.destroy();
  });
});
