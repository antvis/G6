import { Graph } from '@/src';
import { getElementNthDegreeIds, getNodeNthDegreeIds } from '@/src/utils/relation';

describe('relation', () => {
  let graph: Graph;

  beforeAll(() => {
    graph = new Graph({
      data: {
        nodes: [{ id: '1', combo: 'combo1' }, { id: '2' }, { id: '3' }, { id: '4' }, { id: '5' }, { id: '6' }],
        edges: [
          { source: '1', target: '2' },
          { source: '1', target: '3' },
          { source: '2', target: '4' },
          { source: '3', target: '5' },
          { source: '5', target: '6' },
          { source: 'combo1', target: '6' },
        ],
        combos: [{ id: 'combo1' }],
      },
    });
  });

  afterAll(() => {
    graph.destroy();
  });

  it('getElementNthDegreeIds', () => {
    expect(getElementNthDegreeIds(graph, 'node', '1', 0)).toEqual(['1']);
    expect(getElementNthDegreeIds(graph, 'node', '1', 1)).toEqual(['1', '1-2', '1-3', '2', '3']);
    expect(getElementNthDegreeIds(graph, 'edge', '1-2', 0)).toEqual(['1-2']);
    expect(getElementNthDegreeIds(graph, 'edge', '1-2', 1)).toEqual(['1', '2', '1-2']);
    expect(getElementNthDegreeIds(graph, 'edge', '1-2', 2)).toEqual(['1', '1-2', '1-3', '2', '3', '2-4', '4']);
    expect(getElementNthDegreeIds(graph, 'combo', 'combo1', 1)).toEqual(['combo1', 'combo1-6', '6']);
    expect(getElementNthDegreeIds(graph, 'node', '1', 1, 'in')).toEqual(['1']);
    expect(getElementNthDegreeIds(graph, 'node', '1', 1, 'out')).toEqual(['1', '1-2', '1-3', '2', '3']);
  });

  it('does not expand the nodes at the requested depth', () => {
    const lookup = jest.spyOn(graph, 'getRelatedEdgesData');
    try {
      expect(getNodeNthDegreeIds(graph, '1', 0)).toEqual(['1']);
      expect(lookup).not.toHaveBeenCalled();

      expect(getNodeNthDegreeIds(graph, '1', 1, 'out')).toEqual(['1', '1-2', '1-3', '2', '3']);
      expect(lookup.mock.calls).toEqual([['1', 'out']]);

      lookup.mockClear();
      getNodeNthDegreeIds(graph, '1', 3);
      expect(lookup.mock.calls.map(([id]) => id)).toEqual(['1', '2', '3', '4', '5']);
    } finally {
      lookup.mockRestore();
    }
  });

  it('keeps parallel edges and visits shared neighbors once in a directed cycle', () => {
    const cyclic = new Graph({
      data: {
        nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id })),
        edges: [
          { id: 'loop', source: 'a', target: 'a' },
          { id: 'ab1', source: 'a', target: 'b' },
          { id: 'ab2', source: 'a', target: 'b' },
          { id: 'ac', source: 'a', target: 'c' },
          { id: 'ba', source: 'b', target: 'a' },
          { id: 'bd', source: 'b', target: 'd' },
          { id: 'cd', source: 'c', target: 'd' },
        ],
      },
    });
    try {
      expect(getNodeNthDegreeIds(cyclic, 'a', 1, 'in')).toEqual(['a', 'loop', 'ba', 'b']);
      expect(getNodeNthDegreeIds(cyclic, 'a', 2, 'out')).toEqual([
        'a',
        'loop',
        'ab1',
        'ab2',
        'ac',
        'b',
        'ba',
        'bd',
        'c',
        'cd',
        'd',
      ]);
    } finally {
      cyclic.destroy();
    }
  });

  it('getNodeNthDegreeIds', () => {
    expect(getNodeNthDegreeIds(graph, '1', 0)).toEqual(['1']);
    expect(getNodeNthDegreeIds(graph, '1', 1)).toEqual(['1', '1-2', '1-3', '2', '3']);
    expect(getNodeNthDegreeIds(graph, '1', 2)).toEqual(['1', '1-2', '1-3', '2', '2-4', '3', '3-5', '4', '5']);
    expect(getNodeNthDegreeIds(graph, '1', 1, 'in')).toEqual(['1']);
    expect(getNodeNthDegreeIds(graph, '1', 1, 'out')).toEqual(['1', '1-2', '1-3', '2', '3']);
  });
});
