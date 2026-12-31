import type { TreeData } from '@/src/types';
import { treeToGraphData } from '@/src/utils/tree';

describe('tree', () => {
  it('converts a deep chain without overflowing the call stack', () => {
    const depth = 20000;
    let tree: TreeData = { id: String(depth) };
    for (let i = depth - 1; i >= 0; i--) {
      tree = { id: String(i), children: [tree] };
    }

    const { nodes, edges } = treeToGraphData(tree);
    expect(nodes).toHaveLength(depth + 1);
    expect(edges).toHaveLength(depth);
    expect(nodes![depth]).toEqual({ id: String(depth), depth });
    expect(edges![depth - 1]).toEqual({ source: String(depth - 1), target: String(depth) });
  });

  it('uses custom children for both the node hierarchy and the edges', () => {
    const getChildren = jest.fn((node: TreeData) => node.items || []);
    const { nodes, edges } = treeToGraphData(
      { id: 'root', items: [{ id: 'a', items: [{ id: 'b' }] }] },
      { getChildren },
    );

    expect(getChildren).toHaveBeenCalledTimes(3);
    expect(nodes?.map(({ id, children }) => [id, children])).toEqual([
      ['root', ['a']],
      ['a', ['b']],
      ['b', undefined],
    ]);
    expect(edges).toEqual([
      { source: 'root', target: 'a' },
      { source: 'a', target: 'b' },
    ]);
  });

  it('omits filtered children from the parent even when all children are filtered out', () => {
    const { nodes, edges } = treeToGraphData(
      { id: 'root', children: [{ id: 'a' }, { id: 'b', children: [{ id: 'c' }] }] },
      { getChildren: (node) => node.children?.filter((child) => child.id === 'b') || [] },
    );

    expect(nodes).toEqual([
      { id: 'root', depth: 0, children: ['b'] },
      { id: 'b', depth: 1, children: [] },
    ]);
    expect(edges).toEqual([{ source: 'root', target: 'b' }]);
  });

  it('keeps child IDs supplied by a custom node mapper', () => {
    const { nodes } = treeToGraphData(
      { id: 'root', children: [{ id: 'a' }] },
      { getNodeData: (node) => ({ id: node.id, children: [] }) },
    );

    expect(nodes?.[0].children).toEqual([]);
  });

  it('treeToGraphData', () => {
    expect(
      treeToGraphData({
        id: 'root',
        children: [{ id: 'child' }],
      }),
    ).toEqual({
      nodes: [
        {
          id: 'root',
          depth: 0,
          children: ['child'],
        },
        { id: 'child', depth: 1 },
      ],
      edges: [{ source: 'root', target: 'child' }],
    });

    expect(
      treeToGraphData({
        id: 'root',
        style: { fill: 'red' },
        data: { value: 10 },
        children: [{ id: 'child', style: { fill: 'green' }, data: { value: 1 } }],
      }),
    ).toEqual({
      nodes: [
        {
          id: 'root',
          children: ['child'],
          depth: 0,
          style: { fill: 'red' },
          data: { value: 10 },
        },
        { id: 'child', depth: 1, style: { fill: 'green' }, data: { value: 1 } },
      ],
      edges: [{ source: 'root', target: 'child' }],
    });

    expect(
      treeToGraphData(
        {
          id: 'root',
          style: { fill: 'red' },
          data: { value: 10 },
          children: [{ id: 'child', style: { fill: 'green' }, data: { value: 1 } }],
        },
        {
          getEdgeData: (source, target) => ({
            source: source.id,
            target: target.id,
            data: { weight: source.data.value + target.data.value },
          }),
        },
      ),
    ).toEqual({
      nodes: [
        {
          id: 'root',
          children: ['child'],
          depth: 0,
          style: { fill: 'red' },
          data: { value: 10 },
        },
        { id: 'child', depth: 1, style: { fill: 'green' }, data: { value: 1 } },
      ],
      edges: [{ source: 'root', target: 'child', data: { weight: 11 } }],
    });
  });
});
