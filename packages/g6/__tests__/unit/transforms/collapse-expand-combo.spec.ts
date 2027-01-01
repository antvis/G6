import { DataController } from '@/src/runtime/data';
import type { RuntimeContext } from '@/src/runtime/types';
import { CollapseExpandCombo } from '@/src/transforms/collapse-expand-combo';
import type { DrawData, ProcedureData } from '@/src/transforms/types';

describe('CollapseExpandCombo', () => {
  const empty = (): ProcedureData => ({ nodes: new Map(), edges: new Map(), combos: new Map() });

  function setup(collapsed: boolean) {
    const model = new DataController();
    model.setData({
      combos: [
        { id: 'outer', style: { collapsed } },
        { id: 'inner', combo: 'outer' },
      ],
      nodes: [{ id: 'a', combo: 'inner' }, { id: 'b', combo: 'inner' }, { id: 'outside' }],
      edges: [
        { id: 'internal', source: 'a', target: 'b' },
        { id: 'crossing', source: 'b', target: 'outside' },
      ],
    });
    const input: DrawData = { add: empty(), update: empty(), remove: empty() };
    const [outer, inner] = model.getComboData();
    input.update.combos.set('inner', inner);
    input.add.combos.set('outer', outer);
    const transform = new CollapseExpandCombo({ model } as RuntimeContext, {});
    return { model, transform, input };
  }

  it('expands a nested combo only once when it is also queued for update', () => {
    const { model, transform, input } = setup(false);
    const children = jest.spyOn(model, 'getChildrenData');

    transform.beforeDraw(input, {});

    expect(children.mock.calls).toEqual([['outer'], ['inner']]);
    expect([...input.add.combos.keys()]).toEqual(['outer', 'inner']);
    expect(input.update.combos.size).toBe(0);
    expect([...input.add.nodes.keys()]).toEqual(['a', 'b']);
    expect([...input.add.edges.keys()]).toEqual(['internal', 'crossing']);
  });

  it('skips a pending combo removed by a collapsed parent and keeps crossing edges', () => {
    const { transform, input } = setup(true);

    transform.beforeDraw(input, {});

    expect([...input.remove.combos.keys()]).toEqual(['inner']);
    expect([...input.remove.nodes.keys()]).toEqual(['a', 'b']);
    expect([...input.remove.edges.keys()]).toEqual(['internal']);
    expect([...input.add.edges.keys()]).toEqual(['crossing']);
    expect(input.add.nodes.size).toBe(0);
  });
});
