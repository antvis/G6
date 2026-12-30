import type { Graph } from '@/src';
import { DataController } from '@/src/runtime/data';
import type { RuntimeContext } from '@/src/runtime/types';
import {
  getParallelEdges,
  groupByEndpoints,
  isParallelEdges,
  ProcessParallelEdges,
} from '@/src/transforms/process-parallel-edges';
import type { DrawData } from '@/src/transforms/types';
import { idOf } from '@/src/utils/id';
import { transformProcessParallelEdges } from '@@/demos';
import { createDemoGraph } from '@@/utils';

describe('transform-process-parallel-edges', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(transformProcessParallelEdges, { animation: false });
  });

  afterAll(() => {
    graph.destroy();
  });

  it('mode', async () => {
    await expect(graph).toMatchSnapshot(__filename, 'merge-mode');
    graph.updateTransform({ key: 'process-parallel-edges', mode: 'bundle' });
    graph.draw();
    await expect(graph).toMatchSnapshot(__filename, 'bundle-mode');

    await expect(graph).toMatchSnapshot(__filename, 'bundle-add-orange-edge__before');
    graph.addEdgeData([
      {
        id: 'new-edge',
        source: 'node1',
        target: 'node4',
        style: { stroke: '#FF9800', lineWidth: 2 },
      },
      {
        id: 'new-loop',
        source: 'node5',
        target: 'node5',
        style: { stroke: '#FF9800', lineWidth: 2 },
      },
    ]);
    graph.draw();
    await expect(graph).toMatchSnapshot(__filename, 'bundle-add-orange-edge__after');

    await expect(graph).toMatchSnapshot(__filename, 'bundle-update-orange-edge__before');
    graph.updateEdgeData([{ id: 'new-edge', source: 'node1', target: 'node6' }]);
    graph.draw();
    await expect(graph).toMatchSnapshot(__filename, 'bundle-update-orange-edge__after');

    await expect(graph).toMatchSnapshot(__filename, 'bundle-remove-purple-edge__before');
    graph.removeEdgeData(['edge1', 'loop1']);
    graph.draw();
    await expect(graph).toMatchSnapshot(__filename, 'bundle-remove-purple-edge__after');
  });

  it('isParallelEdges', () => {
    expect(
      isParallelEdges(
        { source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } },
        { source: 'node2', target: 'node1', style: { sourceNode: 'node2', targetNode: 'node1' } },
      ),
    ).toBe(true);
    expect(
      isParallelEdges(
        { source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } },
        { source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } },
      ),
    ).toBe(true);
    expect(
      isParallelEdges(
        { source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } },
        { source: 'node2', target: 'node3', style: { sourceNode: 'node2', targetNode: 'node3' } },
      ),
    ).toBe(false);
  });

  it('getParallelEdges', () => {
    expect(
      getParallelEdges({ source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } }, [
        { source: 'node2', target: 'node1', style: { sourceNode: 'node2', targetNode: 'node1' } },
      ]),
    ).toEqual([{ source: 'node2', target: 'node1', style: { sourceNode: 'node2', targetNode: 'node1' } }]);
    expect(
      getParallelEdges({ source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } }, [
        { source: 'node1', target: 'node2', style: { sourceNode: 'node1', targetNode: 'node2' } },
        { source: 'node2', target: 'node3', style: { sourceNode: 'node2', targetNode: 'node3' } },
      ]),
    ).toEqual([]);
  });

  it('groupByEndpoints', () => {
    expect(groupByEndpoints(new Map())).toEqual({ edgeMap: new Map(), reverses: {} });
    expect(groupByEndpoints(new Map([['edge1', { source: 'node1', target: 'node2' }]])).edgeMap).toEqual(
      new Map([['node1-node2', [{ source: 'node1', target: 'node2' }]]]),
    );
    const res = groupByEndpoints(
      new Map([
        ['edge1', { source: 'node1', target: 'node2' }],
        ['edge2', { source: 'node2', target: 'node1' }],
      ]),
    );
    expect(res.edgeMap).toEqual(
      new Map([
        [
          'node1-node2',
          [
            { source: 'node1', target: 'node2' },
            { source: 'node2', target: 'node1' },
          ],
        ],
      ]),
    );
    expect(res.reverses).toEqual({ 'node2|node1|1': true });
  });

  it('groupByEndpoints with different actual ends sharing a key', () => {
    const edge = (id: string, source: string, target: string) => ({
      id,
      source,
      target,
      style: { sourceNode: source, targetNode: target },
    });
    const edges = [edge('e1', 'a-b', 'c'), edge('e2', 'a', 'b-c'), edge('e3', 'b-c', 'a'), edge('e4', 'c', 'a-b')];
    const { edgeMap, reverses } = groupByEndpoints(new Map(edges.map((e) => [e.id, e])));

    expect([...edgeMap].map(([key, group]) => [key, group.map(idOf)])).toEqual([['a-b-c', ['e1', 'e4', 'e2', 'e3']]]);
    expect(reverses).toEqual({ 'c|a-b|1': true, 'b-c|a|3': true });
  });

  it('scans the edges a fixed number of times regardless of how many edges are drawn', () => {
    const countScans = (count: number) => {
      const model = new DataController();
      const edges = Array.from({ length: count }, (_, i) => ({ id: `edge${i}`, source: 'node1', target: 'node2' }));
      model.addData({ nodes: [{ id: 'node1' }, { id: 'node2' }], edges });

      const procedure = () => ({ nodes: new Map(), edges: new Map(), combos: new Map() });
      const input: DrawData = { add: procedure(), update: procedure(), remove: procedure() };
      edges.forEach((edge) => input.add.edges.set(edge.id, { ...edge }));

      const getEdgeData = jest.spyOn(model, 'getEdgeData');
      const getElementDataById = jest.spyOn(model, 'getElementDataById');
      new ProcessParallelEdges({ model } as RuntimeContext, {
        type: 'process-parallel-edges',
        mode: 'bundle',
      }).beforeDraw(input);

      expect([...input.add.edges.keys()]).toEqual(edges.map(idOf));
      // 每条边查找两次端点 | Two end lookups per edge
      expect(getElementDataById).toHaveBeenCalledTimes(count * 2);
      return getEdgeData.mock.calls.length;
    };

    expect(countScans(20)).toBe(countScans(2));
  });
});
