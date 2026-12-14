import type { Graph } from '@/src';
import { DataController } from '@/src/runtime/data';
import type { ID } from '@/src/types';
import { idOf } from '@/src/utils/id';
import { createGraph } from '@@/utils';

describe('element z-index', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = createGraph({
      data: {
        nodes: [
          { id: 'node-1', style: { x: 150, y: 150, fill: 'red' } },
          { id: 'node-2', style: { x: 175, y: 175, fill: 'green' } },
          { id: 'node-3', style: { x: 200, y: 200, fill: 'blue' } },
        ],
      },
      theme: 'light',
      node: {
        style: {
          size: 50,
        },
      },
    });

    await graph.render();
  });

  afterAll(() => {
    graph.destroy();
  });

  it('front', async () => {
    graph.frontElement('node-2');

    await expect(graph).toMatchSnapshot(__filename, 'front');
  });

  it('to', async () => {
    graph.setElementZIndex({ 'node-2': -1 });

    await expect(graph).toMatchSnapshot(__filename);
  });
});

describe('front z-index of several elements', () => {
  const createController = (topZIndex: number) => {
    const controller = new DataController();
    controller.setData({
      nodes: [
        { id: 'node-1', style: { zIndex: 5 } },
        { id: 'node-2', style: { zIndex: topZIndex } },
        { id: 'node-3', style: { zIndex: 3 } },
        { id: 'node-4' },
        { id: 'node-5', style: { zIndex: -2 } },
        { id: 'node-6', combo: 'combo-2' },
      ],
      edges: [
        { id: 'edge-1', source: 'node-1', target: 'node-2', style: { zIndex: 4 } },
        { id: 'edge-2', source: 'node-2', target: 'node-3' },
        { source: 'node-4', target: 'node-5' },
      ],
      combos: [
        { id: 'combo-1', style: { zIndex: 2 } },
        { id: 'combo-2', combo: 'combo-1' },
      ],
    });
    return controller;
  };

  it('getFrontZIndexes(ids) returns what getFrontZIndex returns for each id', () => {
    // node-2 at 3: node-1 alone holds the highest zIndex; at 5: node-1 and node-2 share it
    [3, 5].forEach((topZIndex) => {
      const controller = createController(topZIndex);
      const { nodes, edges, combos } = controller.getData();
      const all = [...nodes, ...edges, ...combos].map(idOf);
      const lists: ID[][] = [
        ...all.map((id) => [id]),
        ['node-1', 'node-2'],
        ['node-2', 'node-3'],
        ['node-1', 'edge-1', 'combo-1', 'node-6'],
        ['node-4', 'node-4'],
        ['node-4-node-5', 'node-5'],
        all,
      ];

      lists.forEach((ids) => {
        const zIndexes = controller.getFrontZIndexes(ids);
        ids.forEach((id) => expect([ids, id, zIndexes.get(id)]).toEqual([ids, id, controller.getFrontZIndex(id)]));
      });
    });

    const single = new DataController();
    single.setData({ nodes: [{ id: 'node-1', style: { zIndex: 2 } }] });
    expect(single.getFrontZIndexes(['node-1']).get('node-1')).toBe(single.getFrontZIndex('node-1'));
  });

  it('frontElement on k nodes does not scan every element once per node', async () => {
    const nodes = Array.from({ length: 200 }, (_, i) => ({ id: `${i}` }));
    const edges = nodes.slice(1).map((node, i) => ({ id: `edge-${i}`, source: `${i}`, target: node.id }));
    const graph = createGraph({ animation: false, data: { nodes, edges } });
    await graph.render();

    // @ts-expect-error context is private property
    const spy = jest.spyOn(graph.context.model.model, 'getAllNodes');
    await graph.frontElement('0');
    const scansForOne = spy.mock.calls.length;
    spy.mockClear();

    const ids = nodes.slice(100).map((node) => node.id);
    await graph.frontElement(ids);
    expect(spy).toHaveBeenCalledTimes(scansForOne);
    // node 0 is at 1 now, so the others go above it
    ids.forEach((id) => expect(graph.getElementZIndex(id)).toBe(2));

    spy.mockRestore();
    graph.destroy();
  });
});
