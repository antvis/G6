import type { ClickSelectOptions, Graph } from '@/src';
import { CommonEvent, NodeEvent } from '@/src';
import { createGraph } from '@@/utils';

describe('behavior click-select deselect in multiple mode', () => {
  let graph: Graph;

  // a - b - c   d
  const create = async (options: Partial<ClickSelectOptions>) => {
    graph = createGraph({
      animation: false,
      data: {
        nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
        edges: [
          { id: 'ab', source: 'a', target: 'b' },
          { id: 'bc', source: 'b', target: 'c' },
        ],
      },
      behaviors: [{ type: 'click-select', multiple: true, ...options }],
    });
    await graph.render();
    graph.emit(CommonEvent.KEY_DOWN, { key: 'shift' });
  };

  const click = async (id: string) => {
    graph.emit(NodeEvent.CLICK, { target: { id }, targetType: 'node' });
    await new Promise((resolve) => setTimeout(resolve));
  };

  const getStates = () =>
    Object.fromEntries(['a', 'b', 'c', 'd', 'ab', 'bc'].map((id) => [id, graph.getElementState(id)]));

  afterEach(() => graph.destroy());

  it('leaves no state behind without unselectedState', async () => {
    await create({ degree: 1, neighborState: 'active' });

    await click('a');
    expect(getStates()).toStrictEqual({ a: ['selected'], b: ['active'], c: [], d: [], ab: ['active'], bc: [] });

    await click('a');
    expect(getStates()).toStrictEqual({ a: [], b: [], c: [], d: [], ab: [], bc: [] });
  });

  it('clears unselectedState when the last element is deselected', async () => {
    await create({ degree: 1, neighborState: 'active', unselectedState: 'inactive' });

    await click('a');
    await click('a');

    expect(getStates()).toStrictEqual({ a: [], b: [], c: [], d: [], ab: [], bc: [] });
  });

  it('applies unselectedState to the deselected element while others are selected', async () => {
    await create({ degree: 1, neighborState: 'active', unselectedState: 'inactive' });

    await click('a');
    await click('d');
    await click('a');

    expect(getStates()).toStrictEqual({
      a: ['inactive'],
      b: ['inactive'],
      c: ['inactive'],
      d: ['selected'],
      ab: ['inactive'],
      bc: ['inactive'],
    });
  });

  it('keeps the states set by the user', async () => {
    await create({ unselectedState: 'inactive' });
    await graph.setElementState({ a: ['highlight'], b: ['highlight'] });

    await click('a');
    await click('a');

    expect(getStates()).toStrictEqual({ a: ['highlight'], b: ['highlight'], c: [], d: [], ab: [], bc: [] });
  });
});
