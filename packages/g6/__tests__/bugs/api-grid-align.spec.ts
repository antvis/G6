import { treeToGraphData } from '@/src';
import { createGraph } from '@@/utils';

describe('aligning a node with the grid origin', () => {
  it.each([true, false])('respects align: %s when collapsing and expanding', async (align) => {
    const graph = createGraph({
      width: 500,
      height: 350,
      data: treeToGraphData({ id: 'root', children: [{ id: 'a' }, { id: 'b' }] }),
      layout: { type: 'grid', begin: [0, 0], cols: 2, animation: false },
    });

    try {
      await graph.render();
      const position = () => graph.getElementPosition('root').slice(0, 2);
      const initial = position();
      expect(initial).not.toEqual([0, 0]);

      await graph.collapseElement('root', { animation: false, align });
      expect(position()).toEqual(align ? initial : [0, 0]);

      await graph.expandElement('root', { animation: false, align });
      expect(position()).toEqual(initial);
    } finally {
      graph.destroy();
    }
  });
});
