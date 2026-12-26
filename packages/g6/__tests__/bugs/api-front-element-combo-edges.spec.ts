import type { Graph } from '@/src';
import { ComboEvent } from '@/src';
import type { ID } from '@/src/types';
import { createGraph } from '@@/utils';

// https://github.com/antvis/G6/issues/6734
describe('bug: api-front-element-combo-edges', () => {
  let graph: Graph;

  beforeEach(async () => {
    graph = createGraph({
      animation: false,
      data: {
        nodes: [
          { id: 'node-1', combo: 'combo-1', style: { x: 100, y: 100 } },
          { id: 'node-2', combo: 'combo-1', style: { x: 100, y: 200 } },
          { id: 'node-3', combo: 'combo-2', style: { x: 300, y: 100 } },
          { id: 'node-4', style: { x: 300, y: 300 } },
        ],
        edges: [
          { id: 'internal', source: 'node-1', target: 'node-2' },
          { id: 'external', source: 'node-1', target: 'node-4' },
          { id: 'behind', source: 'node-2', target: 'node-4', style: { zIndex: -3 } },
          { id: 'between', source: 'node-1', target: 'node-3' },
          { id: 'of-combo', source: 'combo-1', target: 'node-4' },
          { id: 'unrelated', source: 'node-3', target: 'node-4' },
        ],
        combos: [{ id: 'combo-1' }, { id: 'combo-2' }],
      },
      behaviors: ['drag-element'],
    });
    await graph.render();
  });

  afterEach(() => {
    graph.destroy();
  });

  // z-index of the edge relative to its higher end
  const getOffset = (id: ID) => {
    const { source, target } = graph.getEdgeData(id);
    return graph.getElementZIndex(id) - Math.max(graph.getElementZIndex(source), graph.getElementZIndex(target));
  };

  const edges = ['internal', 'external', 'behind', 'between', 'of-combo'];

  it('edges that leave the combo are not covered by it', async () => {
    const offsets = edges.map(getOffset);

    await graph.frontElement('combo-1');

    const zIndex = graph.getElementZIndex('combo-1');
    expect(zIndex).toBeGreaterThan(0);
    ['internal', 'external', 'between'].forEach((id) => expect(graph.getElementZIndex(id)).toBe(zIndex));
    expect(graph.getElementZIndex('unrelated')).toBe(0);

    // edges keep their place relative to the ends, also if they were put behind on purpose
    expect(edges.map(getOffset)).toEqual(offsets);
  });

  it('edges keep their place when both ends are brought to front', async () => {
    const offsets = edges.map(getOffset);

    await graph.frontElement('combo-2');
    await graph.frontElement('combo-1');
    await graph.frontElement('combo-2');
    expect(edges.map(getOffset)).toEqual(offsets);

    await graph.frontElement(['combo-1', 'combo-2', 'node-4']);
    expect(edges.map(getOffset)).toEqual(offsets);
  });

  it.each(['node-4', 'node-1'])('%s was brought to front before', async (id) => {
    await graph.frontElement(id);
    await graph.frontElement('combo-1');
    expect(graph.getElementZIndex('external')).toBe(graph.getElementZIndex('combo-1'));

    await graph.frontElement(id);
    await graph.frontElement('combo-1');
    expect(graph.getElementZIndex('external')).toBe(graph.getElementZIndex('combo-1'));
    expect(graph.getElementZIndex('behind')).toBeLessThan(graph.getElementZIndex('combo-1'));
  });

  it('an edge with a high z-index does not run away from the combo', async () => {
    graph.updateEdgeData([{ id: 'external', style: { zIndex: 100 } }]);
    await graph.draw();

    for (let i = 0; i < 3; i++) {
      await graph.frontElement('combo-1');
      expect(graph.getElementZIndex('external')).toBe(graph.getElementZIndex('combo-1'));
    }
  });

  it('an edge that is brought to front together with the combo is not kept behind', async () => {
    await graph.frontElement(['behind', 'combo-1']);
    expect(graph.getElementZIndex('behind')).toBe(graph.getElementZIndex('combo-1'));
  });

  it('an edge between two combos rises with the one that rises more', async () => {
    await graph.setElementZIndex('combo-1', 5);
    await graph.frontElement(['combo-2', 'combo-1']);
    expect(graph.getElementZIndex('between')).toBe(graph.getElementZIndex('combo-2'));
  });

  it('edges are not lowered if the outer combo is lowered', async () => {
    graph.addComboData([{ id: 'outer', style: { zIndex: 10 } }]);
    graph.updateComboData([{ id: 'combo-1', combo: 'outer' }]);
    await graph.setElementZIndex({ outer: 10, 'combo-1': 0 });

    await graph.frontElement('combo-1');
    expect(graph.getElementZIndex('outer')).toBeLessThan(10);
    expect(graph.getElementZIndex('external')).toBe(0);
  });

  it('drag a combo', () => {
    graph.emit(ComboEvent.DRAG_START, { target: { id: 'combo-1' }, targetType: 'combo' });
    graph.emit(ComboEvent.DRAG, { dx: 10, dy: 10 });
    graph.emit(ComboEvent.DRAG_END, { target: { id: 'combo-1' }, targetType: 'combo' });

    expect(graph.getElementZIndex('external')).toBe(graph.getElementZIndex('combo-1'));
    expect(graph.getElementZIndex('combo-1')).toBeGreaterThan(0);
  });
});
