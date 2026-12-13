import { createGraphCanvas } from '@@/utils';
import type { Node } from '@antv/g6';
import { Graph } from '@antv/g6';

const IMAGE_URL = 'https://gw.alipayobjects.com/mdn/rms_6ae20b/afts/img/A*N4ZMS7gHsUIAAAAAAAAAAABkARQnAQ';

describe('bugs:element-image-expand', () => {
  it('re-expands collapsed image nodes with graph-level src on canvas renderer', async () => {
    const graph = new Graph({
      container: createGraphCanvas(null, 500, 500, 'canvas'),
      animation: false,
      data: {
        nodes: [{ id: 'root', children: ['child1', 'child2'] }, { id: 'child1' }, { id: 'child2' }],
        edges: [
          { source: 'root', target: 'child1' },
          { source: 'root', target: 'child2' },
        ],
      },
      node: {
        type: 'image',
        style: {
          size: 40,
          src: IMAGE_URL,
        },
      },
      layout: { type: 'compact-box' },
    });

    await graph.render();
    await graph.collapseElement('root', false);
    await expect(graph.expandElement('root', false)).resolves.toBeUndefined();

    // @ts-expect-error private property
    const child1 = graph.context.element.getElement<Node>('child1');
    expect(child1?.getShape('key')?.attributes.src).toBe(IMAGE_URL);

    graph.destroy();
  });
});
