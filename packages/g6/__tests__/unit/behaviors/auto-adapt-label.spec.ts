import { Graph, Point, type GraphOptions } from '@/src';
import { AutoAdaptLabel } from '@/src/behaviors';
import { behaviorAutoAdaptLabel } from '@@/demos';
import { createDemoGraph, createGraphCanvas, sleep } from '@@/utils';

describe('behavior auto adapt label', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorAutoAdaptLabel, { animation: false });
  });

  afterAll(() => {
    graph.destroy();
  });

  it('default', async () => {
    await expect(graph).toMatchSnapshot(__filename);
  });

  it('disable', async () => {
    graph.updateBehavior({ key: 'auto-adapt-label', enable: false });
    await expect(graph).toMatchSnapshot(__filename, 'disable');
  });

  it('update options', async () => {
    graph.updateBehavior({ key: 'auto-adapt-label', enable: true, padding: 60 });
    await expect(graph).toMatchSnapshot(__filename, 'padding-60');
  });

  it('update sorter', async () => {
    graph.updateBehavior({ key: 'auto-adapt-label', padding: 0 });
    const origin: Point = [200, 200, 0];
    graph.zoomTo(3, false, origin);
    await expect(graph).toMatchSnapshot(__filename, 'zoom-3');
    graph.zoomTo(1, false, origin);
  });

  it('uses viewport filtering after the first render', async () => {
    const getLabelElements = jest.spyOn(AutoAdaptLabel.prototype as any, 'getLabelElements');
    const getLabelElementsInView = jest.spyOn(AutoAdaptLabel.prototype as any, 'getLabelElementsInView');
    const testGraph = await createDemoGraph(behaviorAutoAdaptLabel, { animation: false });

    try {
      expect(getLabelElements).toHaveBeenCalled();
      const callsAfterInitialRender = getLabelElementsInView.mock.calls.length;

      testGraph.zoomTo(3, false, [200, 200, 0]);
      await sleep(150);

      expect(getLabelElementsInView.mock.calls.length).toBeGreaterThan(callsAfterInitialRender);
    } finally {
      getLabelElements.mockRestore();
      getLabelElementsInView.mockRestore();
      testGraph.destroy();
    }
  });
});

describe('behavior auto adapt label custom sorters', () => {
  // Puts the element with the larger `data.weight` first, i.e. gives its label priority.
  const heavierFirst = (a: { data?: Record<string, unknown> }, b: { data?: Record<string, unknown> }) => {
    const [wa, wb] = [Number(a.data?.weight), Number(b.data?.weight)];
    return wa > wb ? -1 : wa < wb ? 1 : 0;
  };

  const createSortedGraph = async (options: GraphOptions) => {
    const graph = new Graph({
      animation: false,
      container: createGraphCanvas(document.getElementById('container'), 500, 500),
      ...options,
    });
    await graph.render();
    return graph;
  };

  const labelVisibility = (graph: Graph, id: string) =>
    // @ts-expect-error access private property
    graph.context.element!.getElement(id)!.getShape('label').style.visibility;

  // In each case the lighter element comes first in the data, and both labels overlap, so only one can be shown.

  it('sortNode gives the label to the node it sorts first', async () => {
    const graph = await createSortedGraph({
      data: {
        nodes: [
          { id: 'light', data: { weight: 1 }, style: { x: 250, y: 250 } },
          { id: 'heavy', data: { weight: 2 }, style: { x: 250, y: 250 } },
        ],
      },
      node: { style: { labelText: 'label' } },
      behaviors: [{ key: 'auto-adapt-label', type: 'auto-adapt-label', sortNode: heavierFirst }],
    });

    expect(labelVisibility(graph, 'heavy')).toBe('visible');
    expect(labelVisibility(graph, 'light')).toBe('hidden');
    graph.destroy();
  });

  it('sortEdge gives the label to the edge it sorts first', async () => {
    const graph = await createSortedGraph({
      data: {
        nodes: [
          { id: 'source', style: { x: 100, y: 250 } },
          { id: 'target', style: { x: 400, y: 250 } },
        ],
        edges: [
          { id: 'light', source: 'source', target: 'target', data: { weight: 1 } },
          { id: 'heavy', source: 'source', target: 'target', data: { weight: 2 } },
        ],
      },
      edge: { style: { labelText: 'label' } },
      behaviors: [{ key: 'auto-adapt-label', type: 'auto-adapt-label', sortEdge: heavierFirst }],
    });

    expect(labelVisibility(graph, 'heavy')).toBe('visible');
    expect(labelVisibility(graph, 'light')).toBe('hidden');
    graph.destroy();
  });

  it('sortCombo gives the label to the combo it sorts first', async () => {
    const graph = await createSortedGraph({
      data: {
        nodes: [
          { id: 'node-1', combo: 'light', style: { x: 250, y: 250 } },
          { id: 'node-2', combo: 'heavy', style: { x: 250, y: 250 } },
        ],
        combos: [
          { id: 'light', data: { weight: 1 } },
          { id: 'heavy', data: { weight: 2 } },
        ],
      },
      combo: { style: { labelText: 'label' } },
      behaviors: [{ key: 'auto-adapt-label', type: 'auto-adapt-label', sortCombo: heavierFirst }],
    });

    expect(labelVisibility(graph, 'heavy')).toBe('visible');
    expect(labelVisibility(graph, 'light')).toBe('hidden');
    graph.destroy();
  });

  it('sorting with sortNode does not scan every node once per comparison', async () => {
    // Weights 0-99 in scrambled order; node 27 is the heaviest (27 * 37 % 100 = 99).
    const nodes = Array.from({ length: 100 }, (_, i) => ({
      id: `${i}`,
      data: { weight: (i * 37) % 100 },
      style: { x: 250, y: 250 },
    }));
    const sortNode = jest.fn(heavierFirst);
    const graph = await createSortedGraph({
      data: { nodes },
      node: { style: { labelText: 'label' } },
      behaviors: [{ key: 'auto-adapt-label', type: 'auto-adapt-label', sortNode }],
    });
    // @ts-expect-error access private property
    const { model } = graph.context;
    const getNodeData = jest.spyOn(model, 'getNodeData');
    const getAllNodes = jest.spyOn(model.model, 'getAllNodes');
    sortNode.mockClear();

    graph.updateBehavior({ key: 'auto-adapt-label', padding: 0 }); // runs the sort once

    expect(sortNode.mock.calls.length).toBeGreaterThan(nodes.length);
    expect(getNodeData).not.toHaveBeenCalled();
    expect(getAllNodes).not.toHaveBeenCalled();
    expect(labelVisibility(graph, '27')).toBe('visible');
    expect(nodes.filter(({ id }) => labelVisibility(graph, id) === 'visible')).toHaveLength(1);
    graph.destroy();
  });
});
