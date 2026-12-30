import type { Graph } from '@/src';
import { SnakeLayout } from '@/src/layouts/snake';
import { layoutSnake } from '@@/demos/layout-snake';
import { createDemoGraph } from '@@/utils';

describe('snake', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(layoutSnake);
  });

  afterAll(() => {
    graph.destroy();
  });

  it('lays out a long chain without recursive traversal', async () => {
    const nodes = Array.from({ length: 20001 }, (_, index) => ({ id: String(index) }));
    const edges = nodes.slice(1).map((node, index) => ({ source: nodes[index].id, target: node.id }));
    const layout = new SnakeLayout(graph['context']);
    const result = await layout.execute(
      { nodes, edges },
      { type: 'snake', nodeSize: 1, cols: 100, colGap: 1, rowGap: 1 },
    );
    expect(result.nodes).toHaveLength(nodes.length);
    expect(result.nodes?.[20000]).toEqual({ id: '20000', style: { x: 0.5, y: 400.5 } });
  });

  it('follows the links from the source even when the nodes are shuffled', async () => {
    const nodes = [{ id: 'b' }, { id: 'a' }, { id: 'c' }];
    const edges = [
      { source: 'b', target: 'c' },
      { source: 'a', target: 'b' },
    ];
    const layout = new SnakeLayout(graph['context']);
    const options = { type: 'snake', nodeSize: 10, cols: 2, colGap: 2, rowGap: 2 };
    const result = await layout.execute({ nodes, edges }, options);
    expect(result.nodes?.map((node) => node.id)).toEqual(['a', 'b', 'c']);
    const custom = await layout.execute({ nodes, edges }, { ...options, sortBy: () => 0 });
    expect(custom.nodes?.map((node) => node.id)).toEqual(['b', 'a', 'c']);
  });

  it('leaves an empty graph and a disconnected cycle unchanged', async () => {
    const layout = new SnakeLayout(graph['context']);
    const empty = { nodes: [], edges: [] };
    expect(await layout.execute(empty)).toBe(empty);
    const disconnected = {
      nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id })),
      edges: [
        { source: 'a', target: 'b' },
        { source: 'c', target: 'd' },
        { source: 'd', target: 'c' },
      ],
    };
    expect(await layout.execute(disconnected)).toBe(disconnected);
  });

  it('default', async () => {
    await expect(graph).toMatchSnapshot(__filename, 'default');
  });

  it('padding', async () => {
    graph.setLayout((prev) => ({ ...prev, padding: 20 }));
    await graph.layout();
    await expect(graph).toMatchSnapshot(__filename, 'padding-20');
  });

  it('set cols as 1', async () => {
    graph.setLayout((prev) => ({ ...prev, padding: 0, cols: 1 }));
    await graph.layout();
    await expect(graph).toMatchSnapshot(__filename, 'cols-1');
  });

  it('set cols as 20', async () => {
    graph.setLayout((prev) => ({ ...prev, padding: 0, cols: 20 }));
    await graph.layout();
    await expect(graph).toMatchSnapshot(__filename, 'cols-20');
  });

  it('colSep and rowSep', async () => {
    graph.setLayout((prev) => ({ ...prev, cols: 6, colGap: 50, rowGap: 50 }));
    await graph.layout();
    await expect(graph).toMatchSnapshot(__filename, 'gap-50');
  });

  it('anti-clockwise', async () => {
    graph.setLayout((prev) => ({ ...prev, clockwise: false }));
    await graph.layout();
    await expect(graph).toMatchSnapshot(__filename, 'anti-clockwise');
  });
});
