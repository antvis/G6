import { createGraph } from '@@/utils';

describe('bugs:graph-collapse-expand-lock', () => {
  it('collapse and expand keep working after a failed expand', async () => {
    let shouldThrow = false;

    const graph = createGraph({
      animation: false,
      data: {
        nodes: [
          { id: 'a', style: { x: 100, y: 100 } },
          { id: 'b', style: { x: 200, y: 100 } },
          { id: 'c', style: { x: 300, y: 100 } },
          { id: 'd', style: { x: 400, y: 100 } },
        ],
        edges: [
          { source: 'a', target: 'b' },
          { source: 'b', target: 'c' },
          { source: 'c', target: 'd' },
        ],
      },
      node: {
        style: {
          labelText: (datum: { id: string }) => {
            if (shouldThrow) throw new Error('style callback failed');
            return datum.id;
          },
        },
      },
    });
    await graph.render();

    await graph.collapseElement('a', false);

    shouldThrow = true;
    await expect(graph.expandElement('a', false)).rejects.toThrow('style callback failed');
    shouldThrow = false;

    // 之前的失败不应该让后续的收起/展开永久失效
    // A previous failure should not disable later collapse / expand calls
    await graph.collapseElement('c', false);
    expect(graph.getNodeData('c').style?.collapsed).toBe(true);

    await graph.expandElement('c', false);
    expect(graph.getNodeData('c').style?.collapsed).toBe(false);

    graph.destroy();
  });
});
