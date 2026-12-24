import {
  computeNodeBetweennessCentrality,
  computeNodeClosenessCentrality,
  computeNodeEigenvectorCentrality,
} from '@/src/utils/centrality';

const toArray = (result: Map<string | number, number>, ids: string[]) => ids.map((id) => result.get(id)!);

describe('centrality', () => {
  it('eigenvector centrality converges to the principal eigenvector', () => {
    // path 1 - 2 - 3 - 4, principal eigenvector is proportional to [1, phi, phi, 1]
    const ids = ['1', '2', '3', '4'];
    const result = computeNodeEigenvectorCentrality({
      nodes: ids.map((id) => ({ id })),
      edges: [
        { source: '1', target: '2' },
        { source: '2', target: '3' },
        { source: '3', target: '4' },
      ],
    });

    const phi = (1 + Math.sqrt(5)) / 2;
    const norm = Math.sqrt(2 + 2 * phi * phi);
    const expected = [1 / norm, phi / norm, phi / norm, 1 / norm];
    toArray(result, ids).forEach((value, index) => {
      expect(value).toBeCloseTo(expected[index], 4);
    });
  });

  it('eigenvector centrality of a star differs from degree centrality', () => {
    const ids = ['center', 'a', 'b', 'c', 'd'];
    const result = computeNodeEigenvectorCentrality({
      nodes: ids.map((id) => ({ id })),
      edges: ['a', 'b', 'c', 'd'].map((id) => ({ source: 'center', target: id })),
    });

    // star with 4 leaves: center = 1 / sqrt(2), leaves = 1 / (2 * sqrt(2))
    const [center, ...leaves] = toArray(result, ids);
    expect(center).toBeCloseTo(1 / Math.sqrt(2), 4);
    leaves.forEach((value) => expect(value).toBeCloseTo(1 / (2 * Math.sqrt(2)), 4));
  });

  it('eigenvector centrality is not NaN for a graph without edges', () => {
    const ids = ['1', '2', '3'];
    const result = computeNodeEigenvectorCentrality({ nodes: ids.map((id) => ({ id })), edges: [] });

    toArray(result, ids).forEach((value) => expect(Number.isNaN(value)).toBe(false));
  });

  it('closeness and betweenness centrality with weights and parallel edges', () => {
    // weighted: both parallel edges 1 - 2 and the path 1 - 3 - 2 have length 4
    const ids = ['1', '2', '3', '4'];
    const data = {
      nodes: ids.map((id) => ({ id })),
      edges: [
        { id: 'a', source: '1', target: '2', weight: 4 },
        { id: 'b', source: '2', target: '1', weight: 4 },
        { id: 'c', source: '1', target: '3', weight: 2 },
        { id: 'd', source: '3', target: '2', weight: 2 },
        // a missing or zero weight counts as 1
        { id: 'e', source: '2', target: '4', weight: 0 },
        { id: 'f', source: '4', target: 'unknown' },
      ],
    };

    const closeness = computeNodeClosenessCentrality(data);
    expect([...closeness.keys()]).toEqual(ids);
    expect(toArray(closeness, ids)).toEqual([1 / 4, 1 / 3, 1 / 4, 1 / 5]);
    expect(toArray(computeNodeClosenessCentrality(data, false, 'weight'), ids)).toEqual([1 / 11, 1 / 7, 1 / 7, 1 / 9]);

    // 1/3 of the paths between 1 and 2, and between 1 and 4, visit 3
    const betweenness = toArray(computeNodeBetweennessCentrality(data, false, 'weight'), ids);
    [0, 4, 4 / 3, 0].forEach((value, index) => expect(betweenness[index]).toBeCloseTo(value, 10));
  });

  it('closeness centrality is 0 when some nodes are unreachable', () => {
    const data = { nodes: [{ id: '1' }, { id: '2' }, { id: '3' }], edges: [{ source: '1', target: '2' }] };
    expect([...computeNodeClosenessCentrality(data).values()]).toEqual([0, 0, 0]);
  });

  it('betweenness centrality does not enumerate all shortest paths', () => {
    // a chain of 40 diamonds has 2 ** 40 shortest paths between its ends
    const count = 40;
    const nodes = [{ id: 'joint-0' }];
    const edges: { source: string; target: string }[] = [];
    for (let i = 0; i < count; i++) {
      nodes.push({ id: `top-${i}` }, { id: `bottom-${i}` }, { id: `joint-${i + 1}` });
      [`top-${i}`, `bottom-${i}`].forEach((id) => {
        edges.push({ source: `joint-${i}`, target: id }, { source: id, target: `joint-${i + 1}` });
      });
    }

    const result = computeNodeBetweennessCentrality({ nodes, edges });
    for (let i = 0; i < count; i++) {
      // half of the paths between the nodes on the left and the nodes on the right, in both directions
      const expected = (3 * i + 1) * (3 * (count - 1 - i) + 1);
      expect(result.get(`top-${i}`)).toBeCloseTo(expected, 6);
      expect(result.get(`bottom-${i}`)).toBeCloseTo(expected, 6);
    }
  });
});
