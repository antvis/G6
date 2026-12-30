import { layoutCircularBasic } from '@@/demos';
import { createDemoGraph, createGraphCanvas } from '@@/utils';
import { BaseLayout, ExtensionCategory, Graph, register, treeToGraphData, type GraphData } from '@antv/g6';

class NodesOnlyTestLayout extends BaseLayout {
  public id = 'nodes-only-test';

  public async execute(data: GraphData): Promise<GraphData> {
    return {
      nodes: (data.nodes || []).map((node, index) => ({
        id: node.id,
        style: { x: 100 + index * 100, y: 150 },
      })),
    };
  }
}

register(ExtensionCategory.LAYOUT, 'nodes-only-test', NodesOnlyTestLayout);

const createDagreTestData = (): GraphData => ({
  nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
  edges: [
    { id: 'a-b', source: 'a', target: 'b' },
    { id: 'b-c', source: 'b', target: 'c' },
    { id: 'c-d', source: 'c', target: 'd' },
    { id: 'a-d', source: 'a', target: 'd' },
  ],
});

const getEdgeControlPoints = (graph: Graph, id: string) =>
  graph.getEdgeData().find((edge) => edge.id === id)?.style?.controlPoints as unknown[] | undefined;

describe('layout options', () => {
  it('layoutEmptyOptions', async () => {
    const graph = await createDemoGraph(layoutCircularBasic);
    await expect(graph).toMatchSnapshot(__filename, 'empty');
    graph.destroy();
  });

  it('layoutExtraOptions', async () => {
    const graph = await createDemoGraph(layoutCircularBasic);
    await graph.layout({
      type: 'circular',
      radius: 1000,
    });
    await expect(graph).toMatchSnapshot(__filename, 'extra');
    graph.destroy();
  });

  it('layoutOtherTypeOptionsAndRecover', async () => {
    const graph = await createDemoGraph(layoutCircularBasic);
    await graph.layout({
      type: 'concentric',
    });
    await expect(graph).toMatchSnapshot(__filename, 'other-type');
    await graph.layout();
    await expect(graph).toMatchSnapshot(__filename, 'recover');
    graph.destroy();
  });

  it('layoutArrayOptions', async () => {
    const graph = await createDemoGraph(layoutCircularBasic);
    await graph.layout(
      Array.from({ length: 4 }, () => ({
        type: 'circular',
      })),
    );
    await expect(graph).toMatchSnapshot(__filename, 'layout-array');
    graph.destroy();
  });

  it('clears layout-generated controlPoints when switching from dagre to radial', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: createDagreTestData(),
      edge: { type: 'polyline' },
      layout: { type: 'dagre' },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-d')?.length).toBeGreaterThan(0);

    graph.setLayout({ type: 'radial' });
    await graph.layout();

    expect(getEdgeControlPoints(graph, 'a-d')).toEqual([]);
    const edgeElement = (graph as any).context.element.getElement('a-d');
    expect(edgeElement.attributes.controlPoints).toEqual([]);
    graph.destroy();
  });

  it('clears layout-generated controlPoints when switching from dagre to compact-box', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: createDagreTestData(),
      edge: { type: 'polyline' },
      layout: { type: 'dagre' },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-d')?.length).toBeGreaterThan(0);

    graph.setLayout({ type: 'compact-box' });
    await graph.layout();

    expect(getEdgeControlPoints(graph, 'a-d')).toEqual([]);
    const edgeElement = (graph as any).context.element.getElement('a-d');
    expect(edgeElement.attributes.controlPoints).toEqual([]);
    graph.destroy();
  });

  it('clears layout-generated controlPoints when switching from antv-dagre to compact-box', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: createDagreTestData(),
      edge: { type: 'polyline' },
      layout: { type: 'antv-dagre', controlPoints: true },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-d')?.length).toBeGreaterThan(0);

    graph.setLayout({ type: 'compact-box' });
    await graph.layout();

    expect(getEdgeControlPoints(graph, 'a-d')).toEqual([]);
    graph.destroy();
  });

  it('clears layout-generated controlPoints when switching from fishbone to compact-box', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: treeToGraphData({
        id: 'root',
        children: [
          { id: 'c1', children: [{ id: 'g1' }] },
          { id: 'c2', children: [{ id: 'g2' }] },
        ],
      }),
      edge: { type: 'polyline' },
      layout: { type: 'fishbone', vGap: 48, hGap: 48 },
    });

    await graph.render();
    expect(
      graph
        .getEdgeData()
        .some((edge) => Array.isArray(edge.style?.controlPoints) && edge.style.controlPoints.length > 0),
    ).toBe(true);

    graph.setLayout({ type: 'compact-box' });
    await graph.layout();

    graph.getEdgeData().forEach((edge) => {
      expect(edge.style?.controlPoints ?? []).toEqual([]);
    });
    graph.destroy();
  });

  it('clears layout-generated controlPoints when switching from dagre to a layout omitting edges', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: createDagreTestData(),
      edge: { type: 'polyline' },
      layout: { type: 'dagre' },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-d')?.length).toBeGreaterThan(0);

    await graph.layout({ type: 'nodes-only-test' });

    expect(getEdgeControlPoints(graph, 'a-d')).toEqual([]);
    graph.destroy();
  });

  it('clears layout-generated controlPoints from preLayout when switching layout', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: createDagreTestData(),
      edge: { type: 'polyline' },
      layout: { type: 'dagre', preLayout: true },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-d')?.length).toBeGreaterThan(0);

    graph.setLayout({ type: 'compact-box' });
    await graph.layout();

    expect(getEdgeControlPoints(graph, 'a-d')).toEqual([]);
    graph.destroy();
  });

  it('preserves user-supplied controlPoints when layout does not generate them', async () => {
    const data = createDagreTestData();
    const userControlPoints = [[111, 222]];
    data.edges![0].style = { controlPoints: userControlPoints as any };

    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data,
      edge: { type: 'polyline' },
      layout: { type: 'radial' },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-b')).toEqual(userControlPoints);
    graph.destroy();
  });

  it('preserves user-supplied controlPoints that replace layout-generated ones', async () => {
    const graph = new Graph({
      container: createGraphCanvas(document.getElementById('container')),
      animation: false,
      data: createDagreTestData(),
      edge: { type: 'polyline' },
      layout: { type: 'dagre' },
    });

    await graph.render();
    expect(getEdgeControlPoints(graph, 'a-d')?.length).toBeGreaterThan(0);

    const userControlPoints = [[123, 456]];
    graph.updateEdgeData([{ id: 'a-d', style: { controlPoints: userControlPoints as any } }]);

    graph.setLayout({ type: 'radial' });
    await graph.layout();

    expect(getEdgeControlPoints(graph, 'a-d')).toEqual(userControlPoints);
    graph.destroy();
  });
});
