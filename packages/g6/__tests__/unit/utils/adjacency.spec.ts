import { computeNodeEigenvectorCentrality, createAdjacencyMatrix } from '@/src/utils/centrality';

describe('node adjacency matrix', () => {
  const nodes = [{ id: 'a' }, { id: 'b' }];
  const combos = [{ id: 'group' }];
  const edge = { source: 'b', target: 'a' };
  const edges = [edge, { source: 'group', target: 'a' }, { source: 'b', target: 'group' }];

  it.each([true, false])('only includes edges between nodes (directed: %s)', (directed) => {
    expect(createAdjacencyMatrix({ nodes, combos, edges }, directed)).toEqual([
      [0, directed ? 0 : 1],
      [1, 0],
    ]);
    expect(computeNodeEigenvectorCentrality({ nodes, combos, edges }, directed)).toEqual(
      computeNodeEigenvectorCentrality({ nodes, edges: [edge] }, directed),
    );
  });

  it('keeps a node self-loop when a combo is also a target', () => {
    const matrix = createAdjacencyMatrix(
      {
        nodes,
        combos,
        edges: [
          { source: 'a', target: 'a' },
          { source: 'a', target: 'group' },
        ],
      },
      true,
    );
    expect(matrix).toEqual([
      [1, 0],
      [0, 0],
    ]);
    expect(matrix[0]).not.toHaveProperty('-1');
  });
});
